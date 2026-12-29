import { Buffer } from 'buffer';
import * as FileSystem from 'expo-file-system';
import { BinaryInspectionResult, EncodingType } from '@/types/file';

export const CHUNK_SIZE_BYTES = 256 * 1024; // 256 KB per lazy chunk
export const HEADER_INSPECT_BYTES = 4096; // 4 KB binary/encoding probe

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, exponent);
  return `${value >= 100 || exponent === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[exponent]}`;
}

export function formatRelativeDate(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function looksLikeUtf16(bytes: Uint8Array, littleEndian: boolean): boolean {
  if (bytes.length < 4) return false;
  const pairs = Math.floor(bytes.length / 2);
  let zeroOnHighByte = 0;
  let printableAsciiOnLowByte = 0;

  for (let i = 0; i < pairs; i++) {
    const low = littleEndian ? bytes[i * 2] : bytes[i * 2 + 1];
    const high = littleEndian ? bytes[i * 2 + 1] : bytes[i * 2];
    if (high === 0) zeroOnHighByte++;
    if ((low >= 0x20 && low <= 0x7e) || low === 0x0a || low === 0x0d || low === 0x09) {
      printableAsciiOnLowByte++;
    }
  }

  return zeroOnHighByte / pairs > 0.7 && printableAsciiOnLowByte / pairs > 0.7;
}

export function detectEncodingAndBinary(bytes: Uint8Array): BinaryInspectionResult {
  const sampleBytesCount = bytes.length;
  if (sampleBytesCount === 0) {
    return { isBinary: false, encoding: 'UTF-8', bomBytes: 0, sampleBytesCount: 0 };
  }

  // 1. Check Byte Order Marks (BOM)
  if (sampleBytesCount >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return { isBinary: false, encoding: 'UTF-8 BOM', bomBytes: 3, sampleBytesCount };
  }
  if (sampleBytesCount >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return { isBinary: false, encoding: 'UTF-16 LE', bomBytes: 2, sampleBytesCount };
  }
  if (sampleBytesCount >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return { isBinary: false, encoding: 'UTF-16 BE', bomBytes: 2, sampleBytesCount };
  }

  // 2. Check BOM-less UTF-16 heuristic before flagging NUL bytes as binary
  if (looksLikeUtf16(bytes, true)) {
    return { isBinary: false, encoding: 'UTF-16 LE', bomBytes: 0, sampleBytesCount };
  }
  if (looksLikeUtf16(bytes, false)) {
    return { isBinary: false, encoding: 'UTF-16 BE', bomBytes: 0, sampleBytesCount };
  }

  // 3. Binary & ASCII/UTF-8 byte inspection
  let hasNonAscii = false;
  let controlByteCount = 0;

  for (let i = 0; i < sampleBytesCount; i++) {
    const b = bytes[i];
    if (b === 0x00) {
      // NUL byte in non-UTF16 payload is a definitive binary indicator
      return {
        isBinary: true,
        encoding: 'Binary (Forced Text)',
        bomBytes: 0,
        sampleBytesCount,
      };
    }

    if (b > 0x7f) {
      hasNonAscii = true;
    } else if (b < 0x20 && b !== 0x09 && b !== 0x0a && b !== 0x0d && b !== 0x0c && b !== 0x08) {
      controlByteCount++;
    }
  }

  const controlRatio = controlByteCount / sampleBytesCount;
  if (controlRatio > 0.08) {
    return {
      isBinary: true,
      encoding: 'Binary (Forced Text)',
      bomBytes: 0,
      sampleBytesCount,
    };
  }

  return {
    isBinary: false,
    encoding: hasNonAscii ? 'UTF-8' : 'ASCII',
    bomBytes: 0,
    sampleBytesCount,
  };
}

export function decodeBytes(bytes: Uint8Array, encoding: EncodingType): string {
  if (bytes.length === 0) return '';

  if (encoding === 'UTF-16 LE') {
    const evenLen = bytes.length - (bytes.length % 2);
    return Buffer.from(bytes.subarray(0, evenLen)).toString('utf16le');
  }

  if (encoding === 'UTF-16 BE') {
    const evenLen = bytes.length - (bytes.length % 2);
    const swapped = Buffer.allocUnsafe(evenLen);
    for (let i = 0; i < evenLen; i += 2) {
      swapped[i] = bytes[i + 1];
      swapped[i + 1] = bytes[i];
    }
    return swapped.toString('utf16le');
  }

  if (encoding === 'Binary (Forced Text)') {
    // Replace NUL and non-printable control characters with visible middle dots so layout never breaks
    let out = '';
    for (let i = 0; i < bytes.length; i++) {
      const b = bytes[i];
      if (b === 0x0a || b === 0x0d || b === 0x09) {
        out += String.fromCharCode(b);
      } else if (b < 0x20 || b === 0x7f) {
        out += '·';
      } else if (b >= 0x20 && b <= 0x7e) {
        out += String.fromCharCode(b);
      } else {
        out += '·';
      }
    }
    return out;
  }

  return Buffer.from(bytes).toString('utf8');
}

export async function readFileChunkBytes(
  uri: string,
  position: number,
  length: number
): Promise<Uint8Array> {
  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
    position,
    length,
  });
  if (!base64) return new Uint8Array(0);
  return new Uint8Array(Buffer.from(base64, 'base64'));
}

export async function inspectFileHeader(uri: string): Promise<BinaryInspectionResult> {
  const info = await FileSystem.getInfoAsync(uri);
  if (!info.exists) {
    throw new Error('File does not exist at the specified path.');
  }
  const size = info.size ?? 0;
  if (size === 0) {
    return { isBinary: false, encoding: 'UTF-8', bomBytes: 0, sampleBytesCount: 0 };
  }
  const bytes = await readFileChunkBytes(uri, 0, Math.min(HEADER_INSPECT_BYTES, size));
  return detectEncodingAndBinary(bytes);
}

/**
 * Counts trailing incomplete UTF-8 continuation bytes so multi-byte characters
 * spanning a chunk boundary are never corrupted.
 */
function trailingUtf8IncompleteLength(bytes: Uint8Array): number {
  const len = bytes.length;
  if (len === 0) return 0;

  let check = 0;
  for (let i = 1; i <= Math.min(4, len); i++) {
    const b = bytes[len - i];
    if ((b & 0x80) === 0) {
      return 0; // ASCII terminator
    }
    if ((b & 0xc0) === 0xc0) {
      // Found leading byte
      let expectedBytes = 1;
      if ((b & 0xe0) === 0xc0) expectedBytes = 2;
      else if ((b & 0xf0) === 0xe0) expectedBytes = 3;
      else if ((b & 0xf8) === 0xf0) expectedBytes = 4;
      return i < expectedBytes ? i : 0;
    }
    check++;
    if (check >= 3) return 0;
  }
  return 0;
}

export interface SearchMatch {
  lineIndex: number;
  column: number;
  length: number;
}

/**
 * Streaming, chunked text loader designed for instant opening of 50MB+ logs & CSVs.
 * Reads fixed-size byte windows lazily and splits lines incrementally.
 */
export class ChunkedTextSession {
  public readonly uri: string;
  public totalBytes = 0;
  public loadedBytes = 0;
  public encoding: EncodingType = 'UTF-8';
  public lines: string[] = [];

  private bomSkipped = false;
  private bomBytes = 0;
  private trailingRawBytes: Uint8Array = new Uint8Array(0);
  private pendingLinePrefix = '';
  private initialized = false;

  constructor(uri: string, preferredEncoding?: EncodingType) {
    this.uri = uri;
    if (preferredEncoding) {
      this.encoding = preferredEncoding;
    }
  }

  public get hasMore(): boolean {
    return !this.initialized || this.loadedBytes < this.totalBytes;
  }

  public get progress(): number {
    if (this.totalBytes === 0) return 1;
    return Math.min(1, this.loadedBytes / this.totalBytes);
  }

  public async init(forcedEncoding?: EncodingType): Promise<void> {
    const info = await FileSystem.getInfoAsync(this.uri);
    if (!info.exists) {
      throw new Error('File not found on device.');
    }
    this.totalBytes = info.size ?? 0;

    const probe = await inspectFileHeader(this.uri);
    this.encoding = forcedEncoding ?? probe.encoding;
    this.bomBytes = probe.bomBytes;
    this.bomSkipped = this.bomBytes === 0;
    this.loadedBytes = 0;
    this.lines = [];
    this.trailingRawBytes = new Uint8Array(0);
    this.pendingLinePrefix = '';
    this.initialized = true;

    if (this.totalBytes === 0) {
      this.lines = [''];
      return;
    }

    await this.loadNextChunk();
  }

  public async loadNextChunk(chunkSize: number = CHUNK_SIZE_BYTES): Promise<boolean> {
    if (!this.initialized) {
      await this.init();
      return true;
    }
    if (this.loadedBytes >= this.totalBytes) {
      return false;
    }

    const startOffset = !this.bomSkipped ? this.bomBytes : this.loadedBytes;
    this.bomSkipped = true;
    const remaining = this.totalBytes - startOffset;
    const readLength = Math.min(chunkSize, remaining);
    if (readLength <= 0) {
      this.loadedBytes = this.totalBytes;
      return false;
    }

    const rawChunk = await readFileChunkBytes(this.uri, startOffset, readLength);
    this.loadedBytes = startOffset + rawChunk.length;
    const isFinalChunk = this.loadedBytes >= this.totalBytes;

    // Combine leftover multi-byte fragment from previous chunk
    let combined: Uint8Array;
    if (this.trailingRawBytes.length > 0) {
      combined = new Uint8Array(this.trailingRawBytes.length + rawChunk.length);
      combined.set(this.trailingRawBytes, 0);
      combined.set(rawChunk, this.trailingRawBytes.length);
      this.trailingRawBytes = new Uint8Array(0);
    } else {
      combined = rawChunk;
    }

    let decodable = combined;
    if (!isFinalChunk) {
      if (this.encoding === 'UTF-8' || this.encoding === 'UTF-8 BOM') {
        const incomplete = trailingUtf8IncompleteLength(combined);
        if (incomplete > 0) {
          this.trailingRawBytes = combined.slice(combined.length - incomplete);
          decodable = combined.subarray(0, combined.length - incomplete);
        }
      } else if (
        (this.encoding === 'UTF-16 LE' || this.encoding === 'UTF-16 BE') &&
        combined.length % 2 !== 0
      ) {
        this.trailingRawBytes = combined.slice(combined.length - 1);
        decodable = combined.subarray(0, combined.length - 1);
      }
    }

    const text = decodeBytes(decodable, this.encoding).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const fullText = this.pendingLinePrefix + text;
    const split = fullText.split('\n');

    if (!isFinalChunk) {
      this.pendingLinePrefix = split.pop() ?? '';
    } else {
      this.pendingLinePrefix = '';
    }

    if (split.length > 0) {
      this.lines.push(...split);
    } else if (isFinalChunk && this.lines.length === 0) {
      this.lines.push('');
    }

    return true;
  }

  /**
   * Computes line & word counts across currently loaded text, or scans up to 8MB cleanly.
   */
  public getLoadedStats(): { lineCount: number; wordCount: number; isApproximate: boolean } {
    let words = 0;
    for (let i = 0; i < this.lines.length; i++) {
      const trimmed = this.lines[i].trim();
      if (trimmed.length > 0) {
        words += trimmed.split(/\s+/).length;
      }
    }

    if (!this.hasMore || this.loadedBytes === 0) {
      return { lineCount: this.lines.length, wordCount: words, isApproximate: false };
    }

    const ratio = this.totalBytes / this.loadedBytes;
    return {
      lineCount: Math.round(this.lines.length * ratio),
      wordCount: Math.round(words * ratio),
      isApproximate: true,
    };
  }
}

export async function readTextUpToLimit(
  uri: string,
  maxBytes: number = 2 * 1024 * 1024
): Promise<{ text: string; encoding: EncodingType; truncated: boolean }> {
  const info = await FileSystem.getInfoAsync(uri);
  if (!info.exists) throw new Error('File not found.');
  const totalSize = info.size ?? 0;
  const probe = await inspectFileHeader(uri);
  const readSize = Math.min(totalSize, maxBytes);
  const raw = await readFileChunkBytes(uri, probe.bomBytes, Math.max(0, readSize - probe.bomBytes));
  const text = decodeBytes(raw, probe.encoding);
  return {
    text,
    encoding: probe.encoding,
    truncated: totalSize > maxBytes,
  };
}
