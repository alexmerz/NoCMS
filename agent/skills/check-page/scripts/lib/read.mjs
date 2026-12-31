// Reads the files of a website without any package
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { decode, parseHtml } from './embeds.mjs';

export const readText = (file) => readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
export const listFiles = (directory, skip = []) => {
  const result = [];
  const walk = (at) => {
    for (const entry of readdirSync(path.join(directory, at), { withFileTypes: true })) {
      const name = at ? `${at}/${entry.name}` : entry.name;
      if (entry.isDirectory()) { if (!skip.includes(entry.name)) walk(name); } else result.push(name);
    }
  };
  if (existsSync(directory)) walk('');
  return result.sort();
};

// --- Metadata of pages: the part of YAML the data format uses. Anything else is an error, never a guess ---

function scalar(text, line) {
  const value = text.trim();
  if (value === '' || value === '~' || value === 'null') return null;
  if (value[0] === '"') {
    const m = /^("(?:[^"\\]|\\.)*")\s*(#.*)?$/.exec(value);
    if (!m) throw new Error(`line ${line}: quotation marks are not closed`);
    try { return JSON.parse(m[1]); } catch { throw new Error(`line ${line}: ${m[1]} cannot be read`); }
  }
  if (value[0] === "'") {
    const m = /^'((?:[^']|'')*)'\s*(#.*)?$/.exec(value);
    if (!m) throw new Error(`line ${line}: quotation marks are not closed`);
    return m[1].replace(/''/g, "'");
  }
  if (value[0] === '[') {
    const m = /^\[(.*)\]\s*(#.*)?$/.exec(value);
    if (!m) throw new Error(`line ${line}: the list is not closed in the same line`);
    const items = m[1].match(/"(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^,]+/g) ?? [];
    return items.map((item) => item.trim()).filter(Boolean).map((item) => scalar(item, line));
  }
  if (/^[{&*!|>%@`]/.test(value)) throw new Error(`line ${line}: this notation is not supported: ${value.slice(0, 40)}`);
  const plain = value.replace(/\s+#.*$/, '');
  if (/:\s/.test(plain) || plain.endsWith(':')) throw new Error(`line ${line}: a value with a colon needs quotation marks`);
  if (plain === 'true' || plain === 'false') return plain === 'true';
  if (/^-?\d+(\.\d+)?$/.test(plain)) return Number(plain);
  return plain;
}

export function parseYaml(text, firstLine = 1) {
  const lines = text.split('\n').map((raw, i) => ({ raw, no: i + firstLine, indent: raw.search(/\S/), text: raw.trim() })).filter((l) => l.text && !l.text.startsWith('#'));
  let at = 0;
  const pair = (l, content) => {
    const m = /^([A-Za-z_][\w-]*|"[^"]+"):(?:\s+(.*))?$/.exec(content);
    if (!m) throw new Error(`line ${l.no}: "name: value" expected`);
    return [m[1].replace(/"/g, ''), m[2] ?? ''];
  };
  const block = (indent) => {
    if (lines[at].text.startsWith('- ') || lines[at].text === '-') {
      const list = [];
      while (at < lines.length && lines[at].indent === indent && /^-(\s|$)/.test(lines[at].text)) {
        const l = lines[at];
        const content = l.text.slice(1).trim();
        if (/^([A-Za-z_][\w-]*):(\s|$)/.test(content)) {
          const inner = indent + l.text.indexOf(content);
          lines[at] = { ...l, indent: inner, text: content };
          list.push(block(inner));
        } else { list.push(scalar(content, l.no)); at++; }
      }
      return list;
    }
    const map = {};
    while (at < lines.length && lines[at].indent === indent && !/^-(\s|$)/.test(lines[at].text)) {
      const l = lines[at];
      const [key, value] = pair(l, l.text);
      if (key in map) throw new Error(`line ${l.no}: "${key}" appears twice`);
      at++;
      const next = lines[at];
      if (value.replace(/^#.*/, '') === '' && next && (next.indent > indent || (next.indent === indent && /^-(\s|$)/.test(next.text)))) map[key] = block(next.indent);
      else map[key] = scalar(value, l.no);
    }
    if (at < lines.length && lines[at].indent > indent) throw new Error(`line ${lines[at].no}: wrong indentation`);
    return map;
  };
  if (!lines.length) return {};
  const result = block(lines[0].indent);
  if (at < lines.length) throw new Error(`line ${lines[at].no}: wrong indentation`);
  return result;
}

export function readDocument(file) {
  const m = /^---\n([\s\S]*?\n)---[ \t]*(?:\n([\s\S]*))?$/.exec(readText(file));
  if (!m) throw new Error('the metadata between the lines --- is missing');
  return { meta: parseYaml(m[1], 2), body: m[2] ?? '' };
}

// --- Tables in the descriptions of the plugin, so that the fields are defined in one place only ---

export function tableAfter(text, header) {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => l.startsWith(`| ${header} |`));
  if (start < 0) throw new Error(`The table "${header}" is missing in the plugin`);
  const rows = [];
  for (let i = start + 2; lines[i]?.startsWith('|'); i++) rows.push(lines[i].split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim()));
  return rows;
}
export const names = (cell) => [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1]);

// --- HTML ----------------------------------------------------------------------------------------

export { decode, parseHtml };

export function xmlProblem(text) {
  const stack = [];
  const body = text.replace(/<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>/g, '');
  if (/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);)/i.test(body)) return 'a character & is not escaped';
  let roots = 0;
  for (const m of body.matchAll(/<(\/?)([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>|</g)) {
    if (!m[2]) return `a tag cannot be read: ${body.slice(m.index, m.index + 40).trim()}`;
    if (m[1]) { if (stack.pop() !== m[2]) return `</${m[2]}> does not fit`; } else { if (!stack.length) roots++; if (!m[4]) stack.push(m[2]); }
  }
  return stack.length ? `<${stack.at(-1)}> is not closed` : roots === 1 ? null : 'there must be exactly one outer element';
}

// --- Size of images ------------------------------------------------------------------------------

export function imageSize(file) {
  const b = readFileSync(file);
  if (b.readUInt32BE(0) === 0x89504e47) return { type: 'png', width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
    const kind = b.toString('latin1', 12, 16);
    if (kind === 'VP8X') return { type: 'webp', width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 };
    if (kind === 'VP8L') { const n = b.readUInt32LE(21); return { type: 'webp', width: (n & 0x3fff) + 1, height: ((n >> 14) & 0x3fff) + 1 }; }
    return { type: 'webp', width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let turned = false;
    for (let i = 2; i < b.length; ) {
      if (b[i] !== 0xff) { i++; continue; }
      const marker = b[i + 1];
      if (marker === 0xff) { i++; continue; }
      const length = b.readUInt16BE(i + 2);
      if (marker === 0xe1 && b.toString('latin1', i + 4, i + 8) === 'Exif') turned = orientation(b.subarray(i + 10, i + 2 + length)) >= 5;
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        const [height, width] = [b.readUInt16BE(i + 5), b.readUInt16BE(i + 7)];
        return turned ? { type: 'jpeg', width: height, height: width } : { type: 'jpeg', width, height };
      }
      i += 2 + length;
    }
  }
  return null;
}
function orientation(t) {
  const le = t.toString('latin1', 0, 2) === 'II';
  const u16 = (o) => (le ? t.readUInt16LE(o) : t.readUInt16BE(o));
  const start = le ? t.readUInt32LE(4) : t.readUInt32BE(4);
  try { for (let i = 0, n = u16(start); i < n; i++) if (u16(start + 2 + i * 12) === 0x0112) return u16(start + 10 + i * 12); } catch { /* damaged */ }
  return 1;
}

// --- Markdown: only what is needed to compare texts and links -----------------------------------

export const letters = (text) => text.normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '').toLowerCase();

export function markdown(source) {
  const lines = source.split('\n');
  const chunks = []; // { text } or { block: { name, values, content } }
  const links = [];
  const images = [];
  let open = [];
  const inline = (text) => {
    const codes = [];
    let t = text.replace(/(`+)([\s\S]*?[^`])\1(?!`)/g, (_, __, code) => `\u0001${codes.push(code) - 1}\u0001`);
    t = t.replace(/!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)(?:\{show=([^}]*)\})?/g, (_, alt, target, show) => { images.push({ target, show, alt }); return ''; });
    t = t.replace(/\[((?:[^\[\]]|\[[^\]]*\])*)\]\(\s*<?([^)\s>]+)>?(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)(?:\{rel=([^}]*)\})?/g, (_, label, target, rel) => { links.push({ target: decode(target), rel, label }); return label; });
    t = t.replace(/<((?:https?|mailto):[^>\s]+)>/g, (_, target) => { links.push({ target: decode(target), rel: undefined, label: target }); return target; });
    t = decode(t.replace(/<!--[\s\S]*?-->/g, '').replace(/<\/?[a-zA-Z][^>]*>/g, ''));
    return t.replace(/\u0001(\d+)\u0001/g, (_, i) => codes[i]);
  };
  const flush = () => { if (open.length) { const text = inline(open.join('\n')); if (letters(text)) chunks.push({ text }); } open = []; };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fence = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fence) {
      flush();
      const code = [];
      for (i++; i < lines.length && !lines[i].trim().startsWith(fence[1]); i++) code.push(lines[i]);
      if (letters(code.join(''))) chunks.push({ text: code.join('\n'), code: true });
      continue;
    }
    const reference = /^\s*\{\{block:([^\s}]+)(.*)\}\}\s*$/.exec(line);
    if (reference) {
      flush();
      const values = {};
      const rest = reference[2].replace(/([A-Za-z][A-Za-z0-9]*)="((?:[^"\\]|\\.)*)"/g, (_, name, value) => { values[name] = value.replace(/\\(.)/g, '$1'); return ''; }).trim();
      let content = null;
      const from = i + 1;
      for (let j = from; j < lines.length && !lines[j].trim().startsWith('{{block:'); j++) if (lines[j].trim() === '{{/block}}') { content = lines.slice(from, j).join('\n'); i = j; break; }
      chunks.push({ block: { name: reference[1], values, content, rest, alone: (!lines[from - 2]?.trim()) } });
      continue;
    }
    if (!line.trim() || /^\s*(\|?\s*:?-{3,}:?\s*)+\|?\s*$/.test(line) || /^\s*([-*_]\s*){3,}$/.test(line)) { flush(); continue; }
    const marked = /^\s*(?:>\s?)*\s*(?:#{1,6}\s+|[-*+]\s+(?:\[[ x]\]\s+)?|\d+[.)]\s+|\|)/.exec(line);
    if (marked) { flush(); open.push(line.slice(marked[0].length)); } else open.push(line.replace(/^\s*(?:>\s?)+/, ''));
  }
  flush();
  return { chunks, links, images };
}
