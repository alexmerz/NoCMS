// HTML, CSS and JavaScript in texts, what a page loads from other servers, and what gets an overlay. The rules are in embedding.md of the skill create-page
// The same file is in design/nocms/ of the render module astro and in the skill check-page

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', ndash: '–', mdash: '—', hellip: '…', copy: '©', shy: '\u00ad', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', bdquo: '„', middot: '·', rsaquo: '›' };
export const decode = (text) => text.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) => (hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(Number(dec)) : ENTITIES[name] ?? all));
const VOID = new Set('area base br col embed hr img input link meta source track wbr'.split(' '));

export function parseHtml(html) {
  const elements = []; // { tag, attrs, parent, open, close, text }, in the order of the document
  const texts = []; // { text, parent }
  const problems = [];
  const stack = [];
  const token = /<!--[\s\S]*?-->|<!doctype[^>]*>|<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/gi;
  let last = 0;
  const addText = (raw) => { if (raw) texts.push({ text: decode(raw), parent: stack.at(-1), at: elements.length }); };
  for (let m; (m = token.exec(html)); ) {
    addText(html.slice(last, m.index));
    last = token.lastIndex;
    if (!m[2]) continue;
    const tag = m[2].toLowerCase();
    if (m[1]) {
      const i = stack.findLastIndex((e) => e.tag === tag);
      if (i < 0) { problems.push(`</${tag}> without a beginning`); continue; }
      for (const e of stack.splice(i)) { e.end = elements.length; if (e.tag !== tag) problems.push(`<${e.tag}> is not closed`); }
      continue;
    }
    const attrs = {};
    for (const a of m[3].matchAll(/([^\s"'=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) attrs[a[1].toLowerCase()] = decode(a[2] ?? a[3] ?? a[4] ?? '');
    const element = { tag, attrs, parent: stack.at(-1), start: elements.length, end: undefined };
    elements.push(element);
    if (VOID.has(tag) || m[3].trimEnd().endsWith('/')) { element.end = elements.length; continue; }
    if (tag === 'script' || tag === 'style') {
      const end = html.toLowerCase().indexOf(`</${tag}`, last);
      element.raw = html.slice(last, end < 0 ? undefined : end);
      element.end = elements.length;
      last = end < 0 ? html.length : html.indexOf('>', end) + 1;
      token.lastIndex = last;
      continue;
    }
    if (tag === 'template') { // nothing in it is part of the page until a script puts it there. Only its texts are read
      const edge = /<(\/?)template\b[^>]*>/gi;
      edge.lastIndex = last;
      let end = null;
      for (let depth = 1; depth && (end = edge.exec(html)); ) depth += end[1] ? -1 : 1;
      element.raw = html.slice(last, end?.index);
      element.end = elements.length;
      for (const t of parseHtml(element.raw).texts) texts.push({ text: t.text, parent: element, at: elements.length });
      last = end ? edge.lastIndex : html.length;
      token.lastIndex = last;
      if (!end) problems.push('<template> is not closed');
      continue;
    }
    stack.push(element);
  }
  addText(html.slice(last));
  for (const e of stack) e.end = elements.length;
  const inside = (e, outer) => { if (!outer) return true; for (let x = e; x; x = x.parent) if (x === outer) return true; return false; };
  return {
    elements, texts, problems, inside,
    all: (test) => elements.filter(typeof test === 'string' ? (e) => e.tag === test : test),
    first: (test) => elements.find(typeof test === 'string' ? (e) => e.tag === test : test),
    text: (outer, without = () => false) => texts.filter((t) => inside(t.parent, outer) && !(() => { for (let x = t.parent; x && x !== outer; x = x.parent) if (without(x)) return true; return false; })()).map((t) => t.text).join(''),
  };
}

const RUNS = /^\s*(javascript|vbscript|data:text\/html)/i;
export const runsScript = (address) => RUNS.test((address ?? '').replace(/[\u0000-\u0020]/g, ''));
const hostOf = (address) => { try { const u = new URL(address.trim(), 'https://own.invalid/'); return /^(https?|wss?):$/.test(u.protocol) && u.hostname !== 'own.invalid' ? u.hostname : null; } catch { return null; } };
const inCss = (css) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)|@import\s+(?:"([^"]*)"|'([^']*)')/gi)].map((m) => m.slice(1).find((x) => x !== undefined));
// Namespaces and vocabularies are names, nothing is loaded from there
const inScript = (code) => [...code.matchAll(/(?:https?:|wss?:)?\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+[^\s"'`<>\\)]*/gi)].filter((m) => /["'`]/.test(code[m.index - 1] ?? '')).map((m) => m[0]).filter((x) => !/\/\/(www\.w3\.org|schema\.org)\b/.test(x));

// sure: loaded as soon as the page or file is opened. maybe: only an address in a script or in a data attribute. later: in a template, such as an embed behind an overlay
const result = () => ({ sure: new Set(), maybe: new Set(), later: new Set() });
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
    if (e.tag === 'template') { const inner = hostsOfHtml(parseHtml(e.raw ?? '')); for (const set of [inner.sure, inner.maybe, inner.later]) for (const h of set) r.later.add(h); continue; }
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
    for (const [k, v] of Object.entries(a)) if (/^on/.test(k)) put(r.maybe, inScript(`"${v}`)); else if (/^data-(?!link$)/.test(k) && /^\s*(https?:)?\/\//.test(v)) put(r.maybe, [v]);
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
  const { sure, maybe, later } = hostsOfHtml(doc);
  return { kinds, hosts: new Set([...sure, ...maybe, ...later]), doc };
}

// --- Overlay -------------------------------------------------------------------------------------

// The servers a piece of HTML contacts on its own, without those that need no overlay. parties: data/third-party.json, isOwn(host): belongs to the website
export function covered(doc, parties, isOwn) {
  const { sure, maybe } = hostsOfHtml(doc);
  return [...sure, ...(doc.first('script') ? maybe : [])].filter((h) => !isOwn(h) && parties[h]?.overlay !== false);
}
// Whether the website shows overlays at all. Only then it needs the texts beginning with "embed"
export const usesOverlay = (config, parties) => config.embedOverlay !== false && Object.values(parties).some((p) => p?.service && p.overlay !== false);

const escaped = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const web = (address) => { const a = (address ?? '').trim().replace(/^\/\//, 'https://'); return /^https?:\/\//i.test(a) ? a : undefined; };
const OWN = /\sdata-(?:preview|preview-image|height|link)=(?:"[^"]*"|'[^']*')/gi;

// The overlay in place of a complete piece of HTML. Returns the piece itself if it needs none.
// site: { config, parties, isOwn, strings, language, anchor(href, text) -> HTML, image(name) -> HTML }
export function overlay(html, site) {
  const { config, parties, strings, language } = site;
  if (config.embedOverlay === false) return html;
  const doc = parseHtml(html);
  const hosts = covered(doc, parties, site.isOwn);
  if (!hosts.length) return html;
  const fail = (text) => { throw new Error(`the embed from ${hosts.join(', ')} ${text}`); };
  if (doc.problems.length) fail(`must be complete HTML without empty lines: ${doc.problems[0]}`);
  for (const h of hosts) if (!parties[h]?.service || !parties[h].privacyUrl) fail(`needs an overlay: "service" and "privacyUrl" of ${h} are missing in data/third-party.json`);
  const names = [...new Set(hosts.map((h) => parties[h].service))];
  if (names.length > 1) fail(`belongs to several services (${names.join(', ')}). Separate them, or give them the same "service"`);
  const [name] = names;
  const { privacyUrl } = parties[hosts[0]];
  const privacy = typeof privacyUrl === 'string' ? privacyUrl : privacyUrl[language];
  if (!web(privacy)) fail(`needs an overlay: "privacyUrl" of ${hosts[0]} is missing or not valid in the language ${language}`);
  const value = (key) => doc.first((e) => e.attrs[key])?.attrs[key];
  const text = (key) => strings[key].replaceAll('{provider}', name);
  const frame = doc.first((e) => ['iframe', 'embed', 'object', 'video', 'audio'].includes(e.tag));
  const height = [value('data-height'), frame?.attrs.height, /(?:^|;)\s*height:\s*(\d+)px/i.exec(frame?.attrs.style ?? '')?.[1]].find((x) => /^\d+(px)?$/.test(x ?? ''));
  const link = web(value('data-link') ?? value('data-href')) ?? web(frame?.attrs.src ?? frame?.attrs.data) ?? doc.all((e) => e.tag === 'a' && web(e.attrs.href)).at(-1)?.attrs.href;
  const image = value('data-preview-image');
  const preview = value('data-preview');
  return [
    `<div class="embed" data-embed="${escaped(name)}" role="group" aria-label="${escaped(frame?.attrs.title || name)}">`,
    `<div class="embed-cover"${height ? ` style="min-height:${parseInt(height, 10)}px"` : ''}>`,
    image && site.image(image),
    preview && `<p class="embed-preview">${escaped(preview)}</p>`,
    `<p class="embed-notice">${escaped(text('embedNotice'))} ${site.anchor(web(privacy), text('embedPrivacy'))}</p>`,
    link && `<p class="embed-link">${site.anchor(web(link), text('embedLink'))}</p>`,
    '</div>',
    `<button type="button" role="switch" aria-checked="false" hidden>${escaped(text('embedSwitch'))}</button>`,
    `<template>${html.replace(OWN, '')}</template>`,
    '</div>',
  ].filter(Boolean).join('\n');
}

// What the visitor has turned on, together with the script. Stands once at the end of the content. always: also visible if nothing is turned on
export const overviewOfEmbeds = (strings, root, always = false) => [
  `<details class="embed-overview" data-embed-overview${always ? '="always" open' : ''} hidden>`,
  `<summary>${escaped(strings.embedOverview)}</summary>`,
  `<p hidden>${escaped(strings.embedNone)}</p>`,
  `<ul data-label="${escaped(strings.embedSwitch)}"></ul>`,
  '</details>',
  `<script src="${escaped(root)}embeds.js" defer></script>`,
].join('\n');
