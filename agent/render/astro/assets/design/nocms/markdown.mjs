// Markdown of pages and blocks -> parts: { type: 'html' | 'image' | 'block' }
import MarkdownIt from 'markdown-it';
import { parseHtml } from './embeds.mjs';

export const esc = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const REFERENCE = /^\{\{block:([a-z0-9-]+)((?:\s+[A-Za-z][A-Za-z0-9]*="(?:[^"\\]|\\.)*")*)\s*\}\}$/;
const CLOSE = '{{/block}}';

function blockReference(state, startLine, endLine, silent) {
  const text = (line) => state.src.slice(state.bMarks[line] + state.tShift[line], state.eMarks[line]).trim();
  const first = text(startLine);
  if (!first.startsWith('{{block:') && first !== CLOSE) return false;
  if (silent) return true;
  const match = REFERENCE.exec(first);
  if (!match) throw new Error(`Block reference not valid: ${first}`);
  if (state.level > 0) throw new Error(`A block reference must be in a paragraph of its own: ${first}`);
  const values = {};
  for (const [, name, value] of match[2].matchAll(/([A-Za-z][A-Za-z0-9]*)="((?:[^"\\]|\\.)*)"/g)) values[name] = value.replace(/\\(.)/g, '$1');
  let next = startLine + 1;
  let content = null;
  for (let line = next; line < endLine; line++) {
    if (text(line).startsWith('{{block:')) break;
    if (text(line) === CLOSE) {
      content = state.src.slice(state.bMarks[startLine + 1], state.bMarks[line]);
      next = line + 1;
      break;
    }
  }
  const token = state.push('nocms_block', '', 0);
  token.meta = { name: match[1], values, content };
  state.line = next;
  return true;
}

const md = new MarkdownIt({ html: true });
md.block.ruler.before('fence', 'nocms_block', blockReference, { alt: ['paragraph', 'list', 'blockquote'] });

const mark = (i) => `NCMSFIELD${i}X`;
const MARK = /NCMSFIELD(\d+)X/g;

// Values of a block with mode "fields" are inserted after parsing, so that they are never read as Markdown
function insertFields(source, fields) {
  const found = [];
  const text = source.replace(/(?<!\{)\{([a-z][A-Za-z0-9]*)(\.label)?\}(?!\})/g, (all, name, label) => {
    if (!fields[name]) return all;
    found.push(label ? { text: fields[name].label } : fields[name].value);
    return mark(found.length - 1);
  });
  return { text, found };
}

function dropMissing(tokens, found) {
  const missing = (token) => token.type === 'inline' && [...token.content.matchAll(MARK)].some((m) => !found[m[1]]);
  for (;;) {
    const at = tokens.findIndex(missing);
    if (at < 0) return tokens;
    let start = -1;
    for (const type of ['list_item_open', 'tr_open']) {
      let depth = 0;
      for (let i = at; i >= 0 && start < 0; i--) {
        if (tokens[i].type === type.replace('_open', '_close')) depth++;
        else if (tokens[i].type === type && depth-- === 0) start = i;
      }
      if (start >= 0) break;
    }
    if (start < 0) start = at - 1;
    let end = start;
    for (let depth = 0; ; end++) {
      depth += tokens[end].nesting;
      if (depth === 0) break;
    }
    tokens.splice(start, end - start + 1);
    // a list without items is nothing
    for (let i = 0; i + 1 < tokens.length; i++) {
      if (/^(bullet|ordered)_list_open$/.test(tokens[i].type) && tokens[i + 1].type === tokens[i].type.replace('open', 'close')) tokens.splice(i--, 2);
    }
  }
}

// context: link(href, rel) -> { href, target, rel }, image(href, show) -> image, figure(image) -> HTML, embed(html) -> html or its overlay, block(meta) -> part
export function render(source, context, fields = {}) {
  const { text, found } = insertFields(source.replace(/\r\n/g, '\n'), fields);
  const tokens = dropMissing(md.parse(text, {}), found);
  const plain = (value) => value.replace(MARK, (_, i) => found[i].text);
  const raw = (value) => value.replace(MARK, (_, i) => esc(found[i].text)); // within HTML

  const embeds = new Set(); // inline tokens that are nothing but an embed
  const images = new Map(); // inline token -> image, if the image is alone in its paragraph
  tokens.forEach((token, index) => {
    if (token.type === 'html_block') { token.content = context.embed(raw(token.content)); return; }
    if (token.type === 'fence' || token.type === 'code_block') { token.content = plain(token.content); return; }
    if (token.type !== 'inline') return;
    const children = token.children;
    const own = children.filter((child) => !(child.type === 'text' && !child.content.trim()));
    if (own[0]?.type === 'image') {
      const show = own.length === 2 && own[1].type === 'text' ? /^\s*\{show=([a-z,\s]+)\}\s*$/.exec(own[1].content) : null;
      if ((own.length === 1 || show) && tokens[index - 1]?.type === 'paragraph_open') {
        images.set(token, context.image(plain(own[0].attrGet('src')), show?.[1]));
        return;
      }
    }
    if (children.some((child) => child.type === 'image')) throw new Error(`An image must be in a paragraph of its own: ${token.content.slice(0, 80)}`);
    const links = [];
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      if (child.type === 'link_open') links.push(child);
      if (child.type === 'link_close') {
        const open = links.pop();
        let rel = '';
        const next = children[i + 1];
        const given = next?.type === 'text' && /^\{rel=([a-z,\s]+)\}/.exec(next.content);
        if (given) { rel = given[1].split(',').map((r) => r.trim()).filter(Boolean).join(' '); next.content = next.content.slice(given[0].length); }
        const link = context.link(plain(open.attrGet('href')), rel);
        open.attrSet('href', link.href);
        if (link.target) open.attrSet('target', link.target);
        if (link.rel) open.attrSet('rel', link.rel);
      } else if (child.type === 'code_inline') child.content = plain(child.content);
      else if (child.type === 'html_inline') child.content = raw(child.content);
      else if (child.type === 'text' && child.content.search(MARK) >= 0) {
        child.type = 'html_inline';
        child.content = esc(child.content).replace(MARK, (_, n) => found[n].html ?? esc(found[n].text));
      }
    }
    // an <iframe> in a line of its own is a paragraph for Markdown
    if (!children.some((child) => child.type === 'html_inline')) return;
    const html = md.renderer.renderInline(children, md.options, {});
    const shown = context.embed(html);
    if (shown === html) return;
    const [before, after] = [tokens[index - 1], tokens[index + 1]];
    if (before?.type !== 'paragraph_open' || parseHtml(html).texts.some((t) => !t.parent && t.text.trim())) throw new Error(`An embed must be in a paragraph of its own: ${token.content.slice(0, 80)}`);
    embeds.add(token);
    before.hidden = after.hidden = true;
    token.content = shown;
  });

  const parts = [];
  let open = [];
  const flush = () => {
    if (open.length) parts.push({ type: 'html', html: md.renderer.render(open, md.options, {}).trim() });
    open = [];
  };
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const content = tokens[i + 1];
    if (token.type === 'paragraph_open' && images.has(content)) {
      const image = images.get(content);
      if (token.level === 0) { flush(); parts.push({ type: 'image', image }); }
      else { const html = new token.constructor('html_block', '', 0); html.content = context.figure(image); open.push(html); }
      i += 2;
    } else if (embeds.has(token)) { const html = new token.constructor('html_block', '', 0); html.content = token.content; open.push(html);
    } else if (token.type === 'nocms_block') { flush(); parts.push(context.block(token.meta)); }
    else open.push(token);
  }
  flush();
  return parts;
}
