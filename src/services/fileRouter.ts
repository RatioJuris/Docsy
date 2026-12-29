import { Alert } from 'react-native';
import {
  EXTENSION_DESCRIPTORS,
  TEXT_AND_CODE_EXTENSIONS,
  extractExtension,
  getFileDescriptor,
} from '@/constants/fileTypes';
import { inspectFileHeader, readFileChunkBytes } from '@/services/chunkedFileReader';
import { DocsyFile, EncodingType, ReaderKind } from '@/types/file';

export interface ResolvedRoute {
  kind: ReaderKind;
  encoding: EncodingType;
  forcedText: boolean;
}

export function isKnownExtension(ext: string): boolean {
  const normalized = ext.toLowerCase();
  return Boolean(EXTENSION_DESCRIPTORS[normalized]) || TEXT_AND_CODE_EXTENSIONS.has(normalized);
}

/**
 * Sniffs common binary/document magic bytes when an Android content:// URI
 * arrives without a filename extension.
 */
async function sniffMagicKind(uri: string): Promise<ReaderKind | null> {
  try {
    const header = await readFileChunkBytes(uri, 0, 32);
    if (header.length >= 5 &&
      header[0] === 0x25 && header[1] === 0x50 && header[2] === 0x44 && header[3] === 0x46 && header[4] === 0x2d
    ) {
      return 'pdf'; // %PDF-
    }
    if (header.length >= 8 &&
      header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47
    ) {
      return 'image'; // PNG
    }
    if (header.length >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) {
      return 'image'; // JPEG
    }
    if (header.length >= 12 &&
      header[0] === 0x52 && header[1] === 0x49 && header[2] === 0x46 && header[3] === 0x46 &&
      header[8] === 0x57 && header[9] === 0x45 && header[10] === 0x42 && header[11] === 0x50
    ) {
      return 'image'; // WEBP
    }
    if (header.length >= 8 &&
      header[4] === 0x66 && header[5] === 0x74 && header[6] === 0x79 && header[7] === 0x70
    ) {
      return 'video'; // MP4 / MOV / M4V (ftyp)
    }
    if (header.length >= 4 &&
      header[0] === 0x1a && header[1] === 0x45 && header[2] === 0xdf && header[3] === 0xa3
    ) {
      return 'video'; // WebM / Matroska (EBML)
    }
  } catch {
    // Ignore header sniff errors and continue to standard text/binary inspection
  }
  return null;
}

/**
 * Resolves the appropriate modular reader for any file.
 * - Known formats route directly to PDF, Image, SVG, Office, Zip, Markdown, or Text/Code.
 * - Extensionless Android content:// files check magic signatures first.
 * - Unknown extensions run an encoding + binary byte inspection on the first 4 KB:
 *   - Printable text (UTF-8, UTF-16, ASCII) opens directly in the Plain Text Reader.
 *   - Binary bytes prompt the user with a native confirmation Alert
 *     ("This appears to be a binary file. Open as raw text anyway?").
 */
export async function resolveFileRouteWithBinaryCheck(
  file: DocsyFile
): Promise<ResolvedRoute | null> {
  const ext = (file.extension || extractExtension(file.name)).toLowerCase();
  const descriptor = getFileDescriptor(ext);

  if (isKnownExtension(ext) && descriptor.kind !== 'text' && descriptor.kind !== 'markdown') {
    return {
      kind: descriptor.kind,
      encoding: 'UTF-8',
      forcedText: false,
    };
  }

  if (!ext) {
    const magicKind = await sniffMagicKind(file.uri);
    if (magicKind) {
      return {
        kind: magicKind,
        encoding: 'UTF-8',
        forcedText: false,
      };
    }
  }

  let inspection;
  try {
    inspection = await inspectFileHeader(file.uri);
  } catch {
    return {
      kind: descriptor.kind,
      encoding: 'UTF-8',
      forcedText: false,
    };
  }

  if (!inspection.isBinary) {
    return {
      kind: descriptor.kind === 'markdown' ? 'markdown' : 'text',
      encoding: inspection.encoding,
      forcedText: false,
    };
  }

  return new Promise((resolve) => {
    Alert.alert(
      'Binary File',
      'This appears to be a binary file. Open as raw text anyway?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => resolve(null),
        },
        {
          text: 'Open as Text',
          style: 'default',
          onPress: () =>
            resolve({
              kind: 'text',
              encoding: 'Binary (Forced Text)',
              forcedText: true,
            }),
        },
      ],
      { cancelable: true, onDismiss: () => resolve(null) }
    );
  });
}
