import { FilterCategory, ReaderKind } from '@/types/file';

export interface FileTypeDescriptor {
  kind: ReaderKind;
  category: FilterCategory;
  label: string;
  sfSymbol: string;
  ionicon: string;
  tint: string;
}

export const TEXT_AND_CODE_EXTENSIONS = new Set([
  'txt',
  'text',
  'md',
  'markdown',
  'json',
  'jsonl',
  'xml',
  'yaml',
  'yml',
  'html',
  'htm',
  'css',
  'scss',
  'less',
  'js',
  'mjs',
  'cjs',
  'jsx',
  'ts',
  'tsx',
  'py',
  'rb',
  'go',
  'rs',
  'java',
  'kt',
  'swift',
  'c',
  'cpp',
  'h',
  'hpp',
  'cs',
  'php',
  'sh',
  'bash',
  'zsh',
  'sql',
  'log',
  'ini',
  'cfg',
  'conf',
  'toml',
  'env',
  'gitignore',
  'dockerfile',
  'properties',
]);

export const EXTENSION_DESCRIPTORS: Record<string, FileTypeDescriptor> = {
  // PDF
  pdf: {
    kind: 'pdf',
    category: 'pdf',
    label: 'PDF Document',
    sfSymbol: 'doc.richtext.fill',
    ionicon: 'document-text',
    tint: '#FF3B30',
  },
  // Images
  jpg: {
    kind: 'image',
    category: 'all',
    label: 'JPEG Image',
    sfSymbol: 'photo.fill',
    ionicon: 'image',
    tint: '#34C759',
  },
  jpeg: {
    kind: 'image',
    category: 'all',
    label: 'JPEG Image',
    sfSymbol: 'photo.fill',
    ionicon: 'image',
    tint: '#34C759',
  },
  png: {
    kind: 'image',
    category: 'all',
    label: 'PNG Image',
    sfSymbol: 'photo.fill',
    ionicon: 'image',
    tint: '#30B0C7',
  },
  webp: {
    kind: 'image',
    category: 'all',
    label: 'WebP Image',
    sfSymbol: 'photo.fill',
    ionicon: 'image',
    tint: '#32ADE6',
  },
  svg: {
    kind: 'svg',
    category: 'all',
    label: 'SVG Vector Graphic',
    sfSymbol: 'skew',
    ionicon: 'shapes',
    tint: '#AF52DE',
  },
  // Office & E-Books
  docx: {
    kind: 'office',
    category: 'docs',
    label: 'Word Document',
    sfSymbol: 'doc.text.fill',
    ionicon: 'document-text',
    tint: '#007AFF',
  },
  doc: {
    kind: 'office',
    category: 'docs',
    label: 'Legacy Word Document',
    sfSymbol: 'doc.text.fill',
    ionicon: 'document-text',
    tint: '#007AFF',
  },
  rtf: {
    kind: 'office',
    category: 'docs',
    label: 'Rich Text Document',
    sfSymbol: 'doc.plaintext.fill',
    ionicon: 'document-text',
    tint: '#5856D6',
  },
  odt: {
    kind: 'office',
    category: 'docs',
    label: 'OpenDocument Text',
    sfSymbol: 'doc.text.fill',
    ionicon: 'document-text',
    tint: '#007AFF',
  },
  pptx: {
    kind: 'office',
    category: 'docs',
    label: 'PowerPoint Presentation',
    sfSymbol: 'play.rectangle.fill',
    ionicon: 'easel',
    tint: '#FF9500',
  },
  ppt: {
    kind: 'office',
    category: 'docs',
    label: 'Legacy Presentation',
    sfSymbol: 'play.rectangle.fill',
    ionicon: 'easel',
    tint: '#FF9500',
  },
  epub: {
    kind: 'office',
    category: 'docs',
    label: 'EPUB E-Book',
    sfSymbol: 'book.fill',
    ionicon: 'book',
    tint: '#FF6B00',
  },
  // Spreadsheets
  xlsx: {
    kind: 'office',
    category: 'sheets',
    label: 'Excel Spreadsheet',
    sfSymbol: 'tablecells.fill',
    ionicon: 'grid',
    tint: '#34C759',
  },
  xls: {
    kind: 'office',
    category: 'sheets',
    label: 'Legacy Spreadsheet',
    sfSymbol: 'tablecells.fill',
    ionicon: 'grid',
    tint: '#34C759',
  },
  csv: {
    kind: 'office',
    category: 'sheets',
    label: 'CSV Spreadsheet',
    sfSymbol: 'tablecells.fill',
    ionicon: 'grid',
    tint: '#28CD41',
  },
  // Markdown
  md: {
    kind: 'markdown',
    category: 'text',
    label: 'Markdown Document',
    sfSymbol: 'doc.text.magnifyingglass',
    ionicon: 'logo-markdown',
    tint: '#5856D6',
  },
  markdown: {
    kind: 'markdown',
    category: 'text',
    label: 'Markdown Document',
    sfSymbol: 'doc.text.magnifyingglass',
    ionicon: 'logo-markdown',
    tint: '#5856D6',
  },
  // Archives
  zip: {
    kind: 'zip',
    category: 'archives',
    label: 'ZIP Archive',
    sfSymbol: 'doc.zipper',
    ionicon: 'archive',
    tint: '#8E8E93',
  },
  // Video
  mp4: {
    kind: 'video',
    category: 'videos',
    label: 'MP4 Video',
    sfSymbol: 'film',
    ionicon: 'videocam',
    tint: '#FF2D55',
  },
  mov: {
    kind: 'video',
    category: 'videos',
    label: 'QuickTime Video',
    sfSymbol: 'film',
    ionicon: 'videocam',
    tint: '#FF2D55',
  },
  m4v: {
    kind: 'video',
    category: 'videos',
    label: 'M4V Video',
    sfSymbol: 'film',
    ionicon: 'videocam',
    tint: '#FF2D55',
  },
  webm: {
    kind: 'video',
    category: 'videos',
    label: 'WebM Video',
    sfSymbol: 'film',
    ionicon: 'videocam',
    tint: '#FF2D55',
  },
  mkv: {
    kind: 'video',
    category: 'videos',
    label: 'Matroska Video',
    sfSymbol: 'film',
    ionicon: 'videocam',
    tint: '#FF2D55',
  },
  avi: {
    kind: 'video',
    category: 'videos',
    label: 'AVI Video',
    sfSymbol: 'film',
    ionicon: 'videocam',
    tint: '#FF2D55',
  },
  '3gp': {
    kind: 'video',
    category: 'videos',
    label: '3GP Video',
    sfSymbol: 'film',
    ionicon: 'videocam',
    tint: '#FF2D55',
  },
};

export const FILTER_PILLS: { key: FilterCategory; label: string; sfSymbol: string }[] = [
  { key: 'all', label: 'All', sfSymbol: 'square.grid.2x2' },
  { key: 'pdf', label: 'PDF', sfSymbol: 'doc.richtext' },
  { key: 'docs', label: 'Docs', sfSymbol: 'doc.text' },
  { key: 'sheets', label: 'Sheets', sfSymbol: 'tablecells' },
  { key: 'text', label: 'Text & Code', sfSymbol: 'chevron.left.forwardslash.chevron.right' },
  { key: 'videos', label: 'Videos', sfSymbol: 'play.rectangle' },
  { key: 'archives', label: 'Archives', sfSymbol: 'doc.zipper' },
];

export function extractExtension(filename: string): string {
  const clean = filename.split('?')[0].split('#')[0];
  const base = clean.split('/').pop() ?? clean;
  if (base.startsWith('.') && base.indexOf('.', 1) === -1) {
    return base.slice(1).toLowerCase();
  }
  const idx = base.lastIndexOf('.');
  if (idx <= 0 || idx === base.length - 1) {
    return '';
  }
  return base.slice(idx + 1).toLowerCase();
}

export function getFileDescriptor(filenameOrExt: string): FileTypeDescriptor {
  const ext = filenameOrExt.includes('.')
    ? extractExtension(filenameOrExt)
    : filenameOrExt.toLowerCase();

  if (EXTENSION_DESCRIPTORS[ext]) {
    return EXTENSION_DESCRIPTORS[ext];
  }

  if (TEXT_AND_CODE_EXTENSIONS.has(ext)) {
    const labelMap: Record<string, string> = {
      json: 'JSON Data',
      xml: 'XML Document',
      yaml: 'YAML Config',
      yml: 'YAML Config',
      html: 'HTML Document',
      htm: 'HTML Document',
      css: 'Stylesheet',
      js: 'JavaScript Source',
      ts: 'TypeScript Source',
      tsx: 'TypeScript JSX',
      jsx: 'JavaScript JSX',
      py: 'Python Script',
      log: 'Log File',
      ini: 'INI Configuration',
      env: 'Environment Config',
      txt: 'Plain Text',
    };
    return {
      kind: 'text',
      category: 'text',
      label: labelMap[ext] ?? `${ext.toUpperCase()} Source`,
      sfSymbol: ext === 'log' ? 'list.bullet.rectangle' : 'chevron.left.forwardslash.chevron.right',
      ionicon: ext === 'log' ? 'list' : 'code-slash',
      tint: '#5AC8FA',
    };
  }

  // Fallback descriptor: unknown extension routes smoothly to Plain Text Reader
  return {
    kind: 'text',
    category: 'text',
    label: ext ? `${ext.toUpperCase()} File (Text Fallback)` : 'Plain Text Fallback',
    sfSymbol: 'doc.plaintext',
    ionicon: 'document-outline',
    tint: '#8E8E93',
  };
}
