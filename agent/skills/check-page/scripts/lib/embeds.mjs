// HTML, CSS and JavaScript in texts, and what a page loads from other servers. The rules are in embedding.md of the skill create-page
import { parseHtml } from './read.mjs';

const RUNS = /^\s*(javascript|vbscript|data:text\/html)/i;
export const runsScript = (address) => RUNS.test((address ?? '').replace(/[\u0000-\u0020]/g, ''));
const hostOf = (address) => { try { const u = new URL(address.trim(), 'https://own.invalid/'); return /^(https?|wss?):$/.test(u.protocol) && u.hostname !== 'own.invalid' ? u.hostname : null; } catch { return null; } };
const inCss = (css) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)|@import\s+(?:"([^"]*)"|'([^']*)')/gi)].map((m) => m.slice(1).find((x) => x !== undefined));
// Namespaces and vocabularies are names, nothing is loaded from there
const inScript = (code) => [...code.matchAll(/(?:https?:|wss?:)?\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+[^\s"'`<>\\)]*/gi)].filter((m) => /["'`]/.test(code[m.index - 1] ?? '')).map((m) => m[0]).filter((x) => !/\/\/(www\.w3\.org|schema\.org)\b/.test(x));

// sure: loaded as soon as the page or file is opened. maybe: only an address in a script or in a data attribute
const result = () => ({ sure: new Set(), maybe: new Set() });
const put = (set, addresses) => { for (const a of addresses) { const h = hostOf(a ?? ''); if (h) set.add(h); } };
export function hostsOfCss(css) { const r = result(); put(r.sure, inCss(css)); return r; }
export function hostsOfScript(code) { const r = result(); put(r.maybe, inScript(code)); return r; }

const LOADING = /\b(stylesheet|preload|modulepreload|prefetch|preconnect|dns-prefetch|icon|apple-touch-icon|manifest)\b/i;
const isScript = (e) => e.tag === 'script' && /^(|module|text\/javascript|application\/javascript)$/i.test(e.attrs.type ?? '');
export function hostsOfHtml(doc) {
  const r = result();
  const list = (srcset) => (srcset ?? '').split(/,\s+/).map((x) => x.trim().split(/\s+/)[0]).filter(Boolean);
  for (const e of doc.elements) {
    const a = e.attrs;
    if (e.tag === 'script' && /json/i.test(a.type ?? '')) continue;
    if (e.tag === 'script') put(isScript(e) ? r.sure : r.maybe, [a.src]);
    else put(r.sure, [a.src, a.poster, a.background, a.ping, ...list(a.srcset), ...list(a.imagesrcset)]);
    if (e.tag === 'object') put(r.sure, [a.data]);
    if (e.tag === 'link' && LOADING.test(a.rel ?? '')) put(r.sure, [a.href]);
    if (['image', 'use', 'feimage'].includes(e.tag)) put(r.sure, [a.href, a['xlink:href']]);
    put(r.maybe, [a.action, a.formaction]); // sent to it, but only after the visitor has done something
    if (a.style) put(r.sure, inCss(a.style));
    if (e.tag === 'style') put(r.sure, inCss(e.raw ?? ''));
    if (e.tag === 'script') put(r.maybe, inScript(e.raw ?? ''));
    for (const [k, v] of Object.entries(a)) if (/^on/.test(k)) put(r.maybe, inScript(`"${v}`)); else if (/^data-/.test(k) && /^\s*(https?:)?\/\//.test(v)) put(r.maybe, [v]);
    if (a.srcdoc) { const inner = hostsOfHtml(parseHtml(a.srcdoc)); for (const h of inner.sure) r.sure.add(h); for (const h of inner.maybe) r.maybe.add(h); }
  }
  for (const h of r.sure) r.maybe.delete(h);
  return r;
}

// The code in the text of a page or block, without the examples in backticks and code blocks
export function codeIn(source) {
  const kept = [];
  let fence = null;
  let blank = true;
  let list = false;
  for (const line of source.split('\n')) {
    const mark = /^\s*(?:>\s?)*\s*(?:[-*+]\s+|\d+[.)]\s+)?(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) { if (mark && mark[1].startsWith(fence) && !mark[2].trim()) fence = null; kept.push(''); continue; }
    if (mark && !(mark[1][0] === '`' && mark[2].includes('`'))) { fence = mark[1]; kept.push(''); continue; }
    if (/^\s*([-*+]|\d+[.)])\s/.test(line)) list = true; else if (/^\S/.test(line)) list = false;
    const indented = /^( {4}|\t)/.test(line) && !list && blank;
    if (!indented) blank = !line.trim();
    kept.push(indented ? '' : line);
  }
  const text = kept.join('\n')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(?<![`\\])(`+)(?!`)([\s\S]*?[^`])\1(?!`)/g, (all, _, code) => (/\n\s*\n/.test(code) ? all : ''))
    .replace(/\\</g, '')
    .replace(/<[a-z][a-z0-9+.-]{1,31}:[^<>\s]*>|<[^\s<>@"'=]+@[^\s<>"'=]+>/gi, '');
  const doc = parseHtml(text);
  const kinds = new Set();
  for (const e of doc.elements) {
    if (!['script', 'style'].includes(e.tag)) kinds.add('html');
    if (e.tag === 'script' || e.attrs.srcdoc || Object.entries(e.attrs).some(([k, v]) => /^on/.test(k) || (['href', 'src', 'action', 'formaction', 'data', 'xlink:href'].includes(k) && runsScript(v)))) kinds.add('script');
    if (e.tag === 'style' || e.attrs.style !== undefined || (e.tag === 'link' && /stylesheet/i.test(e.attrs.rel ?? ''))) kinds.add('css');
  }
  const { sure, maybe } = hostsOfHtml(doc);
  return { kinds, hosts: new Set([...sure, ...maybe]) };
}
