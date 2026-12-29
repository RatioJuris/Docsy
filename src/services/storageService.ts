import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import JSZip from 'jszip';
import { extractExtension } from '@/constants/fileTypes';
import { DocsyFile, ReadingPreferences } from '@/types/file';

const DOCSY_DIR = `${FileSystem.documentDirectory}docsy_library/`;
const CACHE_ARCHIVE_DIR = `${FileSystem.cacheDirectory}docsy_zip_preview/`;

const KEYS = {
  LIBRARY: 'docsy:library_v1',
  PREFS: 'docsy:reading_prefs_v1',
  SEEDED: 'docsy:seeded_samples_v1',
};

export const DEFAULT_PREFERENCES: ReadingPreferences = {
  theme: 'light',
  fontSize: 15,
  wordWrap: true,
  lineNumbers: true,
  markdownRawMode: false,
};

async function ensureDir(dir: string): Promise<void> {
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  }
}

export async function loadReadingPreferences(): Promise<ReadingPreferences> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.PREFS);
    if (!raw) return DEFAULT_PREFERENCES;
    return { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export async function saveReadingPreferences(prefs: ReadingPreferences): Promise<void> {
  await AsyncStorage.setItem(KEYS.PREFS, JSON.stringify(prefs));
}

export async function loadLibraryFiles(): Promise<DocsyFile[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.LIBRARY);
    if (!raw) return [];
    const parsed: DocsyFile[] = JSON.parse(raw);
    return parsed.sort((a, b) => b.modifiedAt - a.modifiedAt);
  } catch {
    return [];
  }
}

export async function saveLibraryFiles(files: DocsyFile[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.LIBRARY, JSON.stringify(files));
}

export async function importExternalUriToLibrary(
  sourceUri: string,
  filename: string,
  mimeType?: string
): Promise<DocsyFile> {
  await ensureDir(DOCSY_DIR);
  const safeName = filename.replace(/[/\\?%*:|"<>]/g, '_');
  const destUri = `${DOCSY_DIR}${Date.now()}_${safeName}`;
  await FileSystem.copyAsync({ from: sourceUri, to: destUri });
  const info = await FileSystem.getInfoAsync(destUri);

  return {
    id: `file_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    name: safeName,
    uri: destUri,
    extension: extractExtension(safeName),
    size: info.exists ? (info.size ?? 0) : 0,
    modifiedAt: Date.now(),
    mimeType,
    isStarred: false,
  };
}

/**
 * Extracts a single entry inside a .zip archive to a temporary cache file
 * without extracting the entire archive, returning a transient DocsyFile.
 */
export async function extractSingleZipEntryToCache(
  archiveUri: string,
  entryPath: string,
  base64Content: string
): Promise<DocsyFile> {
  await ensureDir(CACHE_ARCHIVE_DIR);
  const entryName = entryPath.split('/').pop() || 'entry.txt';
  const safeName = entryName.replace(/[/\\?%*:|"<>]/g, '_');
  const tempUri = `${CACHE_ARCHIVE_DIR}${Date.now()}_${safeName}`;

  await FileSystem.writeAsStringAsync(tempUri, base64Content, {
    encoding: FileSystem.EncodingType.Base64,
  });
  const info = await FileSystem.getInfoAsync(tempUri);

  return {
    id: `zip_entry_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: entryName,
    uri: tempUri,
    extension: extractExtension(entryName),
    size: info.exists ? (info.size ?? 0) : 0,
    modifiedAt: Date.now(),
    isStarred: false,
    sourceArchiveUri: archiveUri,
    archiveEntryPath: entryPath,
  };
}

/**
 * Seeds offline sample files on first launch so every reader pipeline
 * (Markdown, Code/JSON, CSV Sheet, SVG Vector, ZIP Archive, Unknown Extension Fallback)
 * works immediately.
 */
export async function seedInitialSamplesIfNeeded(): Promise<DocsyFile[]> {
  const alreadySeeded = await AsyncStorage.getItem(KEYS.SEEDED);
  if (alreadySeeded === '1') {
    return loadLibraryFiles();
  }

  await ensureDir(DOCSY_DIR);
  const now = Date.now();

  const samples: { name: string; content: string; isBase64?: boolean; starred?: boolean; ageOffsetMs: number }[] = [
    {
      name: 'Welcome_to_Docsy.md',
      starred: true,
      ageOffsetMs: 60_000,
      content: `# Welcome to Docsy

**Docsy** is a fast, offline-first universal file reader crafted with Apple Human Interface Guidelines.

## What You Can View in Phase 1
- **PDF & Images:** \`.pdf\`, \`.jpg\`, \`.png\`, \`.webp\`, \`.svg\` with pinch-to-zoom.
- **Office & E-Books:** \`.docx\`, \`.xlsx\`, \`.csv\`, \`.pptx\`, \`.epub\`, \`.rtf\`, \`.odt\`.
- **Code & Logs:** Virtualized 60fps chunked rendering for 50MB+ logs, JSON, TypeScript, Python, and Markdown.
- **ZIP Archives:** Browse nested folders inside \`.zip\` files without full extraction.
- **Smart Plain-Text Fallback:** Unknown extensions automatically detect UTF-8/UTF-16/ASCII encoding and open cleanly—never a dead-end.

> Tip: Tap **Aa** in the toolbar to switch between **Light**, **Warm Sepia**, and **True Dark** reading themes!
`,
    },
    {
      name: 'quarterly_metrics.csv',
      starred: true,
      ageOffsetMs: 180_000,
      content: `Quarter,Region,Active Users,Retention Rate,ARR (USD)
Q1 2026,North America,142500,94.2%,$4,820,000
Q1 2026,Europe,98400,91.8%,$3,110,000
Q2 2026,North America,168900,95.1%,$5,640,000
Q2 2026,Europe,115200,92.4%,$3,690,000
Q3 2026,Asia Pacific,87300,90.6%,$2,450,000
Q4 2026,Global Consolidated,612300,93.9%,$19,710,000
`,
    },
    {
      name: 'docsy_architecture.json',
      ageOffsetMs: 420_000,
      content: JSON.stringify(
        {
          app: 'Docsy',
          phase: 1,
          mode: 'offline-reader-only',
          themes: ['light', 'sepia', 'dark'],
          renderers: ['pdf', 'image', 'svg', 'office-webview', 'flashlist-text', 'jszip-browser'],
          performance: {
            chunkSizeKB: 256,
            binaryProbeBytes: 4096,
            virtualizedLines: true,
          },
        },
        null,
        2
      ),
    },
    {
      name: 'runtime_events.log',
      ageOffsetMs: 900_000,
      content: Array.from({ length: 120 }, (_, i) => {
        const ts = new Date(now - (120 - i) * 15_000).toISOString();
        const level = i % 17 === 0 ? 'WARN' : i % 29 === 0 ? 'DEBUG' : 'INFO';
        return `[${ts}] ${level.padEnd(5)} [FileRouter] Chunked reader stream #${i + 1} verified UTF-8 encoding in 1.2ms`;
      }).join('\n'),
    },
    {
      name: 'docsy_emblem.svg',
      ageOffsetMs: 1_500_000,
      content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0A84FF"/>
      <stop offset="100%" stop-color="#0051D5"/>
    </linearGradient>
  </defs>
  <rect x="16" y="16" width="208" height="208" rx="48" fill="url(#bg)"/>
  <rect x="64" y="52" width="112" height="136" rx="16" fill="#FFFFFF"/>
  <rect x="82" y="82" width="76" height="10" rx="5" fill="#007AFF"/>
  <rect x="82" y="106" width="76" height="10" rx="5" fill="#C7C7CC"/>
  <rect x="82" y="130" width="54" height="10" rx="5" fill="#C7C7CC"/>
</svg>`,
    },
    {
      name: 'release_notes.unknownext',
      ageOffsetMs: 2_400_000,
      content: `DOCSY UNKNOWN EXTENSION FALLBACK DEMO
=====================================
Notice this file uses the unrecognized ".unknownext" extension.
Docsy automatically scanned the first 4 KB, verified clean UTF-8/ASCII text encoding,
and opened it seamlessly in the Plain Text Reader without showing any error screen.
`,
    },
  ];

  // Programmatically build a real .zip archive sample with nested folders
  const zip = new JSZip();
  zip.file('README.txt', 'This is a nested file inside project_bundle.zip.\nZero full-archive extraction required!');
  zip.folder('configs')?.file('app.yaml', 'name: Docsy\nversion: 1.0.0\noffline: true\n');
  zip.folder('src')?.file('hello.ts', 'export function greet(name: string): string {\n  return `Hello, ${name}!`;\n}\n');
  const zipBase64 = await zip.generateAsync({ type: 'base64' });
  samples.push({
    name: 'project_bundle.zip',
    content: zipBase64,
    isBase64: true,
    ageOffsetMs: 3_600_000,
  });

  // Programmatically build a spec-compliant 1-page sample PDF with exact xref byte offsets
  const pdfStream =
    'BT\n/F1 20 Tf\n54 730 Td\n(Docsy Universal Reader) Tj\n' +
    '/F1 12 Tf\n0 -30 Td\n(Phase 1 MVP - Offline PDF Preview Sample) Tj\n' +
    '0 -22 Td\n(Pinch to zoom, scroll smoothly, or tap the page pill.) Tj\nET\n';
  const pdfObjects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${pdfStream.length} >>\nstream\n${pdfStream}endstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];
  let pdfDoc = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (const obj of pdfObjects) {
    offsets.push(pdfDoc.length);
    pdfDoc += obj;
  }
  const xrefOffset = pdfDoc.length;
  pdfDoc += `xref\n0 ${pdfObjects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    pdfDoc += `${String(off).padStart(10, '0')} 00000 n \n`;
  }
  pdfDoc += `trailer\n<< /Size ${pdfObjects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  samples.push({
    name: 'Docsy_Quick_Guide.pdf',
    content: pdfDoc,
    ageOffsetMs: 300_000,
  });

  const createdFiles: DocsyFile[] = [];
  for (const sample of samples) {
    const uri = `${DOCSY_DIR}${sample.name}`;
    await FileSystem.writeAsStringAsync(uri, sample.content, {
      encoding: sample.isBase64 ? FileSystem.EncodingType.Base64 : FileSystem.EncodingType.UTF8,
    });
    const info = await FileSystem.getInfoAsync(uri);
    createdFiles.push({
      id: `sample_${sample.name}`,
      name: sample.name,
      uri,
      extension: extractExtension(sample.name),
      size: info.exists ? (info.size ?? 0) : 0,
      modifiedAt: now - sample.ageOffsetMs,
      isStarred: Boolean(sample.starred),
      lastOpenedAt: sample.starred ? now - sample.ageOffsetMs : undefined,
      isSample: true,
    });
  }

  await saveLibraryFiles(createdFiles);
  await AsyncStorage.setItem(KEYS.SEEDED, '1');
  return createdFiles;
}
