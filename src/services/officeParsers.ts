import { Buffer } from 'buffer';
import * as FileSystem from 'expo-file-system';
import JSZip from 'jszip';
import mammoth from 'mammoth';
import { marked } from 'marked';
import * as XLSX from 'xlsx';
import { ThemePalette } from '@/constants/theme';
import { readTextUpToLimit } from '@/services/chunkedFileReader';

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapDocumentHtml(
  bodyHtml: string,
  palette: ThemePalette,
  fontSize: number,
  extraCss = '',
  extraScript = ''
): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=4.0, user-scalable=yes" />
  <style>
    :root {
      --bg: ${palette.background};
      --card: ${palette.card};
      --text: ${palette.textPrimary};
      --muted: ${palette.textSecondary};
      --border: ${palette.separator};
      --accent: ${palette.accent};
      --code-bg: ${palette.tintPill};
      --highlight: ${palette.searchHighlight};
      --active-highlight: ${palette.activeSearchHighlight};
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: var(--bg);
      color: var(--text);
      font-family: system-ui, -apple-system, Roboto, "Helvetica Neue", sans-serif;
      font-size: ${fontSize}px;
      line-height: 1.62;
      -webkit-font-smoothing: antialiased;
      -webkit-user-select: text;
      user-select: text;
      -webkit-touch-callout: default;
    }
    .doc-container {
      padding: 18px 18px 64px 18px;
      max-width: 860px;
      margin: 0 auto;
      word-wrap: break-word;
    }
    h1, h2, h3, h4 {
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif;
      line-height: 1.25;
      margin-top: 1.25em;
      margin-bottom: 0.5em;
    }
    h1 { font-size: 1.65em; font-weight: 700; }
    h2 { font-size: 1.35em; font-weight: 600; border-bottom: 1px solid var(--border); padding-bottom: 4px; }
    h3 { font-size: 1.15em; font-weight: 600; }
    p { margin: 0 0 0.85em 0; }
    a { color: var(--accent); text-decoration: none; }
    blockquote {
      margin: 0.9em 0;
      padding: 0.4em 1em;
      border-left: 3px solid var(--accent);
      background: var(--code-bg);
      border-radius: 0 8px 8px 0;
      color: var(--muted);
    }
    pre, code {
      font-family: ui-monospace, "SF Mono", Menlo, monospace;
      font-size: 0.9em;
    }
    code {
      background: var(--code-bg);
      padding: 2px 6px;
      border-radius: 6px;
    }
    pre {
      background: var(--code-bg);
      padding: 12px 14px;
      border-radius: 12px;
      overflow-x: auto;
    }
    pre code {
      background: transparent;
      padding: 0;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 1em 0;
      font-size: 0.92em;
    }
    th, td {
      border: 1px solid var(--border);
      padding: 8px 10px;
      text-align: left;
      vertical-align: top;
    }
    th {
      background: var(--code-bg);
      font-weight: 600;
    }
    img { max-width: 100%; height: auto; border-radius: 8px; }
    mark.docsy-find {
      background: var(--highlight);
      color: inherit;
      border-radius: 3px;
      padding: 0 1px;
    }
    mark.docsy-find.active {
      background: var(--active-highlight);
      outline: 1.5px solid var(--accent);
    }
    ${extraCss}
  </style>
</head>
<body>
  <div class="doc-container" id="docsy-root">
    ${bodyHtml}
  </div>
  <script>
    (function() {
      let currentMarks = [];
      let activeIdx = -1;

      function clearMarks() {
        currentMarks.forEach(mark => {
          const parent = mark.parentNode;
          if (!parent) return;
          parent.replaceChild(document.createTextNode(mark.textContent || ''), mark);
          parent.normalize();
        });
        currentMarks = [];
        activeIdx = -1;
      }

      window.docsyFind = function(query) {
        clearMarks();
        if (!query || !query.trim()) {
          window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'findCount', count: 0, active: -1 }));
          return;
        }
        const root = document.getElementById('docsy-root');
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
        const lowerQ = query.toLowerCase();
        const nodes = [];
        let node;
        while ((node = walker.nextNode())) {
          if (node.parentElement && ['SCRIPT', 'STYLE'].includes(node.parentElement.tagName)) continue;
          if (node.nodeValue && node.nodeValue.toLowerCase().includes(lowerQ)) {
            nodes.push(node);
          }
        }
        nodes.forEach(textNode => {
          const text = textNode.nodeValue || '';
          const lower = text.toLowerCase();
          const frag = document.createDocumentFragment();
          let last = 0;
          let pos;
          while ((pos = lower.indexOf(lowerQ, last)) !== -1) {
            if (pos > last) frag.appendChild(document.createTextNode(text.slice(last, pos)));
            const mark = document.createElement('mark');
            mark.className = 'docsy-find';
            mark.textContent = text.slice(pos, pos + query.length);
            frag.appendChild(mark);
            currentMarks.push(mark);
            last = pos + query.length;
          }
          if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
          textNode.parentNode.replaceChild(frag, textNode);
        });

        if (currentMarks.length > 0) {
          window.docsyJumpToMatch(0);
        } else {
          window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'findCount', count: 0, active: -1 }));
        }
      };

      window.docsyJumpToMatch = function(idx) {
        if (currentMarks.length === 0) return;
        if (activeIdx >= 0 && currentMarks[activeIdx]) {
          currentMarks[activeIdx].classList.remove('active');
        }
        activeIdx = ((idx % currentMarks.length) + currentMarks.length) % currentMarks.length;
        const target = currentMarks[activeIdx];
        target.classList.add('active');
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'findCount',
          count: currentMarks.length,
          active: activeIdx
        }));
      };
    })();
    ${extraScript}
  </script>
</body>
</html>`;
}

async function readBinaryBuffer(uri: string): Promise<Buffer> {
  const b64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return Buffer.from(b64, 'base64');
}

function parseRtfToHtml(rtf: string): string {
  // Lightweight offline RTF text/paragraph extractor
  let text = rtf
    .replace(/\{\\\*[^}]*\}/g, '')
    .replace(/\\par\b/g, '\n\n')
    .replace(/\\line\b/g, '\n')
    .replace(/\\tab\b/g, '\t')
    .replace(/\\'([0-9a-fA-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\u(-?\d+)\??/g, (_, code) => {
      const n = parseInt(code, 10);
      return String.fromCharCode(n < 0 ? n + 65536 : n);
    })
    .replace(/\\[a-zA-Z]+-?\d* ?/g, '')
    .replace(/[{}]/g, '')
    .trim();

  if (!text) text = 'Empty RTF document.';
  return text
    .split(/\n{2,}/)
    .map((p) => `<p>${escapeHtml(p.trim()).replace(/\n/g, '<br/>')}</p>`)
    .join('');
}

function extractLegacyBinaryReadableBlocks(buf: Buffer, label: string): string {
  const blocks: string[] = [];
  // Extract readable ASCII runs >= 5 chars
  const asciiMatches = buf.toString('latin1').match(/[\x20-\x7E\r\n\t]{6,}/g) ?? [];
  // Extract UTF-16LE runs >= 5 chars (common in Word .doc / PowerPoint .ppt)
  const utf16Matches = buf.toString('utf16le').match(/[\x20-\x7E\u00A0-\u024F\r\n\t]{6,}/g) ?? [];

  const combined = [...utf16Matches, ...asciiMatches]
    .map((s) => s.trim())
    .filter((s) => s.length >= 6 && !/^[A-Za-z0-9+/=]{32,}$/.test(s));

  const seen = new Set<string>();
  for (const line of combined) {
    if (!seen.has(line)) {
      seen.add(line);
      blocks.push(`<p>${escapeHtml(line)}</p>`);
    }
    if (blocks.length >= 400) break;
  }

  return `
    <div style="padding:10px 14px;border-radius:12px;background:var(--code-bg);margin-bottom:16px;font-size:0.88em;color:var(--muted);">
      <strong>${escapeHtml(label)}</strong> — Legacy binary container preview. Extracted readable document text below.
    </div>
    ${blocks.length > 0 ? blocks.join('') : '<p>No readable text runs detected in this legacy binary file.</p>'}
  `;
}

export async function renderMarkdownToHtml(
  uri: string,
  palette: ThemePalette,
  fontSize: number
): Promise<string> {
  const { text } = await readTextUpToLimit(uri, 2 * 1024 * 1024);
  const rendered = await marked.parse(text, { gfm: true, breaks: true });
  return wrapDocumentHtml(rendered, palette, fontSize);
}

export async function renderOfficeToHtml(
  uri: string,
  extension: string,
  palette: ThemePalette,
  fontSize: number
): Promise<string> {
  const ext = extension.toLowerCase();

  if (ext === 'docx') {
    const buf = await readBinaryBuffer(uri);
    if (buf.length === 0) {
      throw new Error(
        'This Word document is empty or could not be read. Try re-importing the file.'
      );
    }
    // JSZip (used by mammoth) accepts Buffer/Uint8Array directly. Converting via
    // `new Uint8Array(buf).buffer` yields an empty ArrayBuffer under Hermes, which
    // surfaces as "End of data reached ... Corrupted zip?".
    const result = await mammoth.convertToHtml({ arrayBuffer: buf as unknown as ArrayBuffer });
    const body =
      result.value || '<p>This Word document has no extractable text content.</p>';
    return wrapDocumentHtml(body, palette, fontSize);
  }

  if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') {
    let workbook: XLSX.WorkBook;
    if (ext === 'csv') {
      const { text } = await readTextUpToLimit(uri, 4 * 1024 * 1024);
      workbook = XLSX.read(text, { type: 'string' });
    } else {
      const buf = await readBinaryBuffer(uri);
      workbook = XLSX.read(buf, { type: 'buffer' });
    }

    const sheetNames = workbook.SheetNames;
    if (sheetNames.length === 0) {
      return wrapDocumentHtml('<p>Empty spreadsheet.</p>', palette, fontSize);
    }

    const tabsHtml =
      sheetNames.length > 1
        ? `<div class="sheet-tabs">${sheetNames
            .map(
              (name, idx) =>
                `<button class="sheet-tab ${idx === 0 ? 'active' : ''}" onclick="showSheet(${idx})">${escapeHtml(name)}</button>`
            )
            .join('')}</div>`
        : '';

    const sheetsHtml = sheetNames
      .map((name, idx) => {
        const sheet = workbook.Sheets[name];
        const tableHtml = XLSX.utils.sheet_to_html(sheet, { editable: false });
        return `<div class="sheet-panel" id="sheet-${idx}" style="display:${idx === 0 ? 'block' : 'none'}">
          <div class="table-scroll">${tableHtml}</div>
        </div>`;
      })
      .join('');

    const sheetCss = `
      .doc-container { max-width: 100%; padding: 12px 12px 64px 12px; }
      .sheet-tabs { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 12px; margin-bottom: 8px; border-bottom: 1px solid var(--border); }
      .sheet-tab {
        border: 1px solid var(--border);
        background: var(--card);
        color: var(--text);
        padding: 6px 14px;
        border-radius: 16px;
        font-size: 0.88em;
        font-weight: 500;
        white-space: nowrap;
      }
      .sheet-tab.active { background: var(--accent); color: #fff; border-color: var(--accent); }
      .table-scroll { overflow-x: auto; border-radius: 12px; border: 1px solid var(--border); background: var(--card); }
      table { margin: 0; border: none; }
      tr:first-child td { font-weight: 600; background: var(--code-bg); }
      td { white-space: nowrap; max-width: 340px; overflow: hidden; text-overflow: ellipsis; }
    `;
    const sheetScript = `
      function showSheet(idx) {
        document.querySelectorAll('.sheet-panel').forEach((el, i) => {
          el.style.display = i === idx ? 'block' : 'none';
        });
        document.querySelectorAll('.sheet-tab').forEach((el, i) => {
          el.classList.toggle('active', i === idx);
        });
      }
    `;
    return wrapDocumentHtml(tabsHtml + sheetsHtml, palette, fontSize, sheetCss, sheetScript);
  }

  if (ext === 'rtf') {
    const { text } = await readTextUpToLimit(uri, 2 * 1024 * 1024);
    return wrapDocumentHtml(parseRtfToHtml(text), palette, fontSize);
  }

  if (ext === 'odt') {
    const buf = await readBinaryBuffer(uri);
    const zip = await JSZip.loadAsync(buf);
    const contentXml = await zip.file('content.xml')?.async('text');
    if (!contentXml) {
      return wrapDocumentHtml('<p>Unable to locate ODT content.xml.</p>', palette, fontSize);
    }
    const paragraphs = contentXml.match(/<text:(p|h)[^>]*>[\s\S]*?<\/text:\1>/g) ?? [];
    const html = paragraphs
      .map((tag) => {
        const isHeading = tag.startsWith('<text:h');
        const stripped = tag.replace(/<[^>]+>/g, '').trim();
        if (!stripped) return '';
        return isHeading ? `<h2>${escapeHtml(stripped)}</h2>` : `<p>${escapeHtml(stripped)}</p>`;
      })
      .filter(Boolean)
      .join('');
    return wrapDocumentHtml(html || '<p>Empty ODT document.</p>', palette, fontSize);
  }

  if (ext === 'pptx') {
    const buf = await readBinaryBuffer(uri);
    const zip = await JSZip.loadAsync(buf);
    const slideFiles = Object.keys(zip.files)
      .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
      .sort((a, b) => {
        const na = parseInt(a.match(/slide(\d+)\.xml/i)?.[1] ?? '0', 10);
        const nb = parseInt(b.match(/slide(\d+)\.xml/i)?.[1] ?? '0', 10);
        return na - nb;
      });

    const slidesHtml = await Promise.all(
      slideFiles.map(async (path, index) => {
        const xml = await zip.file(path)!.async('text');
        const runs = xml.match(/<a:t>[\s\S]*?<\/a:t>/g) ?? [];
        const lines = runs
          .map((r) => r.replace(/<\/?a:t>/g, '').trim())
          .filter(Boolean);
        return `
          <div class="slide-card">
            <div class="slide-header">Slide ${index + 1}</div>
            ${
              lines.length > 0
                ? lines.map((l, i) => (i === 0 ? `<h3>${escapeHtml(l)}</h3>` : `<p>${escapeHtml(l)}</p>`)).join('')
                : '<p style="color:var(--muted)">No text on this slide</p>'
            }
          </div>
        `;
      })
    );

    const slideCss = `
      .slide-card {
        background: var(--card);
        border: 1px solid var(--border);
        border-radius: 14px;
        padding: 16px;
        margin-bottom: 14px;
      }
      .slide-header {
        font-size: 0.78em;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--accent);
        margin-bottom: 8px;
      }
    `;
    return wrapDocumentHtml(
      slidesHtml.join('') || '<p>No slides found in presentation.</p>',
      palette,
      fontSize,
      slideCss
    );
  }

  if (ext === 'epub') {
    const buf = await readBinaryBuffer(uri);
    const zip = await JSZip.loadAsync(buf);
    const htmlEntries = Object.keys(zip.files)
      .filter((n) => /\.(xhtml|html|htm)$/i.test(n) && !zip.files[n].dir)
      .sort();

    const chapters: string[] = [];
    for (const entry of htmlEntries.slice(0, 35)) {
      const raw = await zip.file(entry)!.async('text');
      const bodyMatch = raw.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
      const inner = (bodyMatch ? bodyMatch[1] : raw).replace(/<script[\s\S]*?<\/script>/gi, '');
      chapters.push(`<section class="epub-chapter">${inner}</section>`);
    }

    const epubCss = `
      .epub-chapter { padding-bottom: 24px; margin-bottom: 24px; border-bottom: 1px solid var(--border); }
    `;
    return wrapDocumentHtml(
      chapters.join('') || '<p>No readable chapters found in EPUB.</p>',
      palette,
      fontSize,
      epubCss
    );
  }

  // Legacy .doc / .ppt binary containers
  const buf = await readBinaryBuffer(uri);
  const label = ext === 'ppt' ? 'PowerPoint (.ppt)' : 'Word (.doc)';
  return wrapDocumentHtml(extractLegacyBinaryReadableBlocks(buf, label), palette, fontSize);
}
