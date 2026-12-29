export type ThemeMode = 'light' | 'sepia' | 'dark';

export type FilterCategory =
  | 'all'
  | 'pdf'
  | 'docs'
  | 'sheets'
  | 'text'
  | 'videos'
  | 'archives';

export type ReaderKind =
  | 'pdf'
  | 'image'
  | 'svg'
  | 'video'
  | 'office'
  | 'markdown'
  | 'text'
  | 'zip';

export type EncodingType =
  | 'UTF-8'
  | 'UTF-8 BOM'
  | 'UTF-16 LE'
  | 'UTF-16 BE'
  | 'ASCII'
  | 'Binary (Forced Text)';

export interface DocsyFile {
  id: string;
  name: string;
  uri: string;
  extension: string;
  size: number;
  modifiedAt: number;
  mimeType?: string;
  isStarred: boolean;
  lastOpenedAt?: number;
  isSample?: boolean;
  /** Present when viewing an entry inside a .zip archive without full extraction */
  sourceArchiveUri?: string;
  archiveEntryPath?: string;
}

export interface ReadingPreferences {
  theme: ThemeMode;
  fontSize: number;
  wordWrap: boolean;
  lineNumbers: boolean;
  markdownRawMode: boolean;
}

export interface FileInspectorStats {
  fileTypeLabel: string;
  extension: string;
  exactSizeBytes: number;
  formattedSize: string;
  encoding: EncodingType;
  lineCount: number | null;
  wordCount: number | null;
  isApproximateStats?: boolean;
  path: string;
  modifiedAt: number;
}

export interface BinaryInspectionResult {
  isBinary: boolean;
  encoding: EncodingType;
  bomBytes: number;
  sampleBytesCount: number;
}

export interface ZipEntryItem {
  path: string;
  name: string;
  isDirectory: boolean;
  uncompressedSize: number;
  compressedSize: number;
  modifiedAt: number;
}
