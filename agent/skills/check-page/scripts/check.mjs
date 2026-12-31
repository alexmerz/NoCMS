// Checks a NoCMS website for everything that can be decided without judgement. Changes nothing, needs no packages.
//
//   node check.mjs <directory of the website> [--only <part of a path>]… [--online] [--no-output]
//   node check.mjs <directory of the website> --at <time>     checks as if it were this time, for a state prepared for a later publication
//   node check.mjs <directory of the website> --layouts        only lists which layout every page gets, and why
//   node check.mjs <directory of the website> --addresses      only lists all published addresses, for example to compare them after a change
//   node check.mjs <directory of the website> --inventory       only prints the content as JSON: addresses, titles, purpose, dates. For other modules, such as nocms-google-search-console
//
// What is checked is defined by the checklists of the plugin: `- [ ] \`id\`: text`. Items without an id, and those this program
// could not decide for this website, are printed at the end. Exit code: 0 no errors, 1 errors, 2 the check was not possible.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readText } from './lib/read.mjs';
import { loadSite } from './lib/site.mjs';
import { checkSource } from './lib/source.mjs';
import { inventory } from './lib/inventory.mjs';
import { checkOutput } from './lib/output.mjs';

const plugin = fileURLToPath(new URL('../../..', import.meta.url));
const args = process.argv.slice(2);
const only = args.flatMap((a, i) => (a === '--only' ? [args[i + 1]] : []));
const root = path.resolve(args.find((a, i) => !a.startsWith('--') && !['--only', '--at'].includes(args[i - 1])) ?? '.');
const online = args.includes('--online');
const stop = (lines) => { console.log(`The check was not possible:\n${lines.map((l) => `- ${l}`).join('\n')}\n\nCorrect this first. If that does not help, use the checklists instead of this program.`); process.exit(2); };

const at = args.includes('--at') ? args[args.indexOf('--at') + 1] : undefined;
if (args.includes('--at') && !(/^\d{4}-\d\d-\d\dT.*(Z|[+-]\d\d:\d\d)$/.test(at ?? '') && Date.parse(at))) stop([`--at needs a time with an offset, such as 2027-01-04T09:00:00+01:00, not ${at}`]);

const found = [];
const open = new Set();
const seen = new Set();
const add = (level) => (id, where, text) => { const key = `${id}|${where}|${text}`; if (!seen.has(key)) { seen.add(key); found.push({ level, id, where, text }); } };
const tools = { report: add('error'), note: add('note'), left: (id) => open.add(id), now: at ? Date.parse(at) : Date.now() };

const site = loadSite(root, plugin, tools.report);
if (site.broken.length) stop(site.broken);
const { config } = site;
if (args.includes('--addresses')) { console.log([...site.addresses].map(([address, where]) => `${address}  (${where})`).sort().join('\n')); process.exit(0); }
if (args.includes('--inventory')) { await new Promise((ready) => { process.stdout.write(`${JSON.stringify(inventory(site), null, 1)}\n`, ready); }); process.exit(0); }
if (args.includes('--layouts')) {
  if (site.layoutProblems.length) stop(site.layoutProblems.map((p) => `config/layouts.json: ${p}`));
  const overviews = site.overviews.filter((o) => o.layout);
  if (!site.layouts && !overviews.length) stop(['config/layouts.json does not exist, so all pages have the normal layout, except those with a "template"']);
  const groups = {};
  if (site.layouts) for (const p of [...site.pages, ...site.borrowed]) (groups[p.layout.layout ?? 'Not clear, ask the user'] ??= []).push(`- ${p.where}${p.origin ? ` in ${p.l}` : ''} (${p.layout.reason ?? p.layout.problem}${p.live ? '' : ', unpublished'})`);
  for (const [name, list] of Object.entries(groups)) console.log(`${name}: ${list.length}\n${list.join('\n')}\n`);
  if (overviews.length) console.log(`Overviews: ${overviews.length}\n${overviews.map((o) => `- ${o.kind} ${o.id}, ${o.l}: ${o.layout.problem ?? `${o.layout.elements.join(', ')}, order ${[o.layout.order].flat().join(', ')} (${o.layout.reason})`}`).join('\n')}\n`);
  process.exit((site.layouts && [...site.pages, ...site.borrowed].some((p) => p.layout.problem)) || overviews.some((o) => o.layout.problem) ? 1 : 0);
}

// --- Checklists ---
const items = [];
const remarks = [];
const read = (file, prefix = '') => {
  const text = readText(file);
  const base = path.dirname(file);
  const first = text.search(/^- \[ \]/m);
  const intro = first < 0 ? text : text.slice(0, first);
  const parent = /\]\((\.\.\/[\w-]+\/CHECKS\.md)\)/.exec(intro);
  if (parent) { read(path.join(base, parent[1])); remarks.push(...intro.split('\n').filter((l) => /^- /.test(l)).map((l) => l.slice(2))); }
  for (const m of text.matchAll(/^- \[ \] ([\s\S]*?)(?=\n- |\n\n|\n#|\n*$(?![\s\S]))/gm)) {
    const [, id, rest] = /^(?:`([a-z-]+)`: )?([\s\S]*)$/.exec(m[1]);
    items.push({ id, text: prefix + rest.replace(/\s*\n\s*/g, ' ').trim() });
  }
};
read(path.join(plugin, 'skills/check-page/references/technical.md'));
const store = path.join(plugin, 'store', config.store ?? '?', 'STORE.md');
if (existsSync(store) && !only.length) read(store);
const checks = path.join(plugin, 'render', config.render ?? '?', 'CHECKS.md');
const generated = existsSync(site.file('www-public')) && existsSync(checks);
const output = generated && !args.includes('--no-output');
if (output) read(checks);

try {
  checkSource(site, tools);
  // Once more as if everything planned were public. Only what is new then concerns the planned content
  const then = loadSite(root, plugin, () => {}, true);
  if (then.ahead.length) {
    const before = new Set(found.map((f) => `${f.id}|${f.where}|${f.text}`));
    const collect = (add) => (id, where, text) => {
      if (before.has(`${id}|${where}|${text}`) || id === 'planned' || id === 'publish-due') return;
      const planned = then.ahead.find((x) => x.where === where);
      add(id, planned?.from ?? where, `${text}, once the planned content is public`);
    };
    then.planned = [];
    checkSource(then, { report: collect(tools.report), note: collect(tools.note), left: () => {}, now: Math.max(tools.now, ...then.ahead.map((x) => x.time)) });
  }
  if (output) checkOutput(site, tools);
} catch (error) { stop([`The program failed: ${error.stack}`]); }

// --- Links to other websites ---
const links = new Map();
const link = (id, url, where) => { if (/^https?:/i.test(url ?? '') && !url.includes('{')) { const k = url.split('#')[0]; if (!links.has(k)) links.set(k, { id, where }); } };
for (const p of [...site.pages, ...Object.values(site.blocks)]) { for (const s of p.sources ?? []) link('online-sources', s?.url, p.where); for (const x of p.md.links) link('online-links', x.target, p.where); }
for (const [id, a] of Object.entries(site.authors)) for (const x of [...(a.profiles ?? []), ...(a.credentials ?? []), a.affiliation ?? {}]) link('online-profiles', x.url, `data/authors/${id}.json`);
if (online) {
  const queue = [...links].filter(([, { where }]) => !only.length || only.some((o) => where.includes(o)));
  const get = async (url, method) => { const r = await fetch(url, { method, redirect: 'follow', signal: AbortSignal.timeout(8000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; link check)' } }); await r.body?.cancel(); return r.status; };
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let next; (next = queue.shift()); ) {
      const [url, { id, where }] = next;
      let status;
      try { status = await get(url, 'HEAD'); if (status >= 400) status = await get(url, 'GET'); } catch (error) { status = error.cause?.code ?? error.name; }
      if ([404, 410, 'ENOTFOUND'].includes(status)) tools.report(id, where, `does not exist any more (${status}): ${url}`);
      else if (typeof status !== 'number' || status >= 400) tools.note(id, where, `could not be opened (${status}), look at it in a browser: ${url}`);
    }
  }));
} else for (const { id } of links.values()) open.add(id);

// --- Result ---
const active = new Set(items.map((i) => i.id).filter(Boolean));
const relevant = found.filter((f) => active.has(f.id));
const wanted = [...only];
for (const p of site.livePages) if (only.some((o) => p.where.includes(o))) { const { directory, primary } = site.domainOf(p.address); wanted.push(`${directory}/${site.fileOf(p.address)}`, site.urlOf(p.address), ...(p.address === primary ? [`${directory}/index.html`] : [])); };
const shown = relevant.filter((f) => !only.length || wanted.some((o) => f.where.includes(o) || f.text.includes(o)));
console.log(`${site.livePages.length - site.borrowed.length} published and ${site.pages.length - site.livePages.length + site.borrowed.length} unpublished pages, ${site.borrowed.length ? `${site.borrowed.length} shown in country versions without a text of their own, ` : ''}${Object.keys(site.blocks).length} blocks, ${site.languages.length} languages${site.planned.length ? `, ${site.planned.length} planned changes` : ''}`);
if (!generated) console.log('Only the source was checked, because www-public/ or the render module does not exist');
for (const [level, title] of [['error', 'Errors'], ['note', 'Notes']]) {
  const list = shown.filter((f) => f.level === level);
  console.log(`\n${title}: ${list.length}`);
  const count = {};
  for (const f of list) { count[f.id] = (count[f.id] ?? 0) + 1; if (count[f.id] <= 15) console.log(`- [${f.id}] ${f.where}: ${f.text}`); }
  for (const [id, n] of Object.entries(count)) if (n > 15) console.log(`- [${id}] … and ${n - 15} more`);
}
const others = {};
for (const f of relevant) if (!shown.includes(f)) others[f.id] = (others[f.id] ?? 0) + 1;
if (shown.length < relevant.length) console.log(`\nElsewhere, run without --only for details: ${Object.entries(others).map(([id, n]) => `${id} ${n}`).join(', ')}`);
const rest = items.filter((i) => !i.id || open.has(i.id));
if (rest.length) console.log(`\nLeft for you, not checked by this program:\n${rest.map((i) => `- ${i.text}`).join('\n')}`);
if (remarks.length) console.log(`\nApplies to the render module "${config.render}":\n${remarks.map((r) => `- ${r}`).join('\n')}`);
process.exit(shown.some((f) => f.level === 'error') ? 1 : 0);
