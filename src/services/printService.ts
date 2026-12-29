import * as FileSystem from 'expo-file-system';
import { Alert, NativeModules } from 'react-native';
import { ThemePalette } from '@/constants/theme';
import { readTextUpToLimit } from '@/services/chunkedFileReader';
import { renderMarkdownToHtml, renderOfficeToHtml } from '@/services/officeParsers';
import { DocsyFile, ReaderKind } from '@/types/file';

interface NativePrintBridge {
  printHtml: (html: string, jobName: string) => Promise<void>;
  printPdf: (uri: string, jobName: string) => Promise<void>;
}

const nativePrint = NativeModules.DocsyPrint as NativePrintBridge | undefined;

export function isPrintAvailable(): boolean {
  return typeof nativePrint?.printHtml === 'function';
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function withPrintStyles(html: string): string {
  const css =
    '<style>@media print{html,body{background:#fff !important;color:#111 !important;}' +
    ':root{--bg:#fff !important;--card:#fff !important;--text:#111 !important;' +
    '--muted:#444 !important;--border:#ccc !important;--code-bg:#fff !important;}' +
    '.sheet-tabs,.docsy-toolbar{display:none !important;}}</style>';
  return html.includes('</head>') ? html.replace('</head>', `${css}</head>`) : `${css}${html}`;
}

function page(title: string, body: string, extraCss = ''): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8" />` +
    `<meta name="viewport" content="width=device-width, initial-scale=1.0" />` +
    `<title>${escapeHtml(title)}</title><style>` +
    `html,body{margin:0;padding:0;background:#fff;color:#111;font-family:-apple-system,Roboto,sans-serif;}` +
    `.page{padding:24px;}` +
    `.page h1{font-size:20px;margin:0 0 16px;}` +
    `pre{white-space:pre-wrap;word-break:break-word;font:12px/1.45 monospace;margin:0;}` +
    `img,svg{max-width:100%;}` +
    `${extraCss}</style></head><body><main class="page">${body}</main></body></html>`;
}

function imageMime(file: DocsyFile): string {
  const ext = (file.extension || '').toLowerCase();
  if (ext === 'png') return 'image/png';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'svg') return 'image/svg+xml';
  return file.mimeType || 'image/*';
}

export async function printFile(
  file: DocsyFile,
  kind: ReaderKind,
  palette: ThemePalette,
  fontSize: number
): Promise<void> {
  if (!isPrintAvailable()) {
    Alert.alert('Print Unavailable', 'This build does not include the Android print bridge.');
    return;
  }

  if (kind === 'zip' || kind === 'video') {
    Alert.alert(
      'Print Unavailable',
      kind === 'video'
        ? 'Printing is not supported for video files.'
        : 'Printing is not supported for ZIP archives. Open a file inside the archive to print it.'
    );
    return;
  }

  try {
    if (kind === 'pdf') {
      if (typeof nativePrint?.printPdf !== 'function') {
        Alert.alert('Print Unavailable', 'This build does not support native PDF printing.');
        return;
      }
      await nativePrint.printPdf(file.uri, file.name);
      return;
    }

    let html: string;

    if (kind === 'office') {
      html = withPrintStyles(
        await renderOfficeToHtml(file.uri, file.extension, palette, fontSize)
      );
    } else if (kind === 'markdown') {
      html = withPrintStyles(await renderMarkdownToHtml(file.uri, palette, fontSize));
    } else if (kind === 'image') {
      const b64 = await FileSystem.readAsStringAsync(file.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      const src = `data:${imageMime(file)};base64,${b64}`;
      html = page(file.name, `<h1>${escapeHtml(file.name)}</h1><img src="${src}" />`);
    } else if (kind === 'svg') {
      const { text } = await readTextUpToLimit(file.uri, 4 * 1024 * 1024);
      html = page(file.name, `<h1>${escapeHtml(file.name)}</h1>${text}`);
    } else {
      const { text, truncated } = await readTextUpToLimit(file.uri, 4 * 1024 * 1024);
      const notice = truncated
        ? '<p style="color:#666;font:12px sans-serif;">Print preview truncated at 4 MB.</p>'
        : '';
      html = page(
        file.name,
        `<h1>${escapeHtml(file.name)}</h1>${notice}<pre>${escapeHtml(text)}</pre>`
      );
    }

    await nativePrint!.printHtml(html, file.name);
  } catch (err) {
    Alert.alert(
      'Print Failed',
      err instanceof Error ? err.message : 'Unable to prepare this document for printing.'
    );
  }
}
