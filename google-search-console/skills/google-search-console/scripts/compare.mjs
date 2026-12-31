// Compares data of the Search Console with the content of a NoCMS website. Changes nothing, needs no packages and no network.
//
//   node compare.mjs --inventory <file> --data <file from fetch.mjs> [--data <another property>]… [--settings <website>/config/google-search-console.json]
//   node compare.mjs --inventory <file> --pages <export.csv> [--queries <export.csv>] [--page-queries <address> <export.csv>]… [--period <from>..<to>]
//
//   --min <number>     from how many impressions on something is looked at. Default: 50
//   --all              shows everything instead of the 15 most important ones of each kind
//   --page <address>   everything about one page
//   --inspect-list     only prints addresses worth inspecting: public pages nobody saw in the search
//
// It names facts and what stands out. What is behind it, and whether a change makes sense, is decided by Claude and the user.
import { existsSync, readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const stop = (text) => { console.error(text); process.exit(2); };
const all = (name, size = 1) => args.flatMap((a, i) => (a === `--${name}` ? [size === 1 ? args[i + 1] : args.slice(i + 1, i + 1 + size)] : []));
const text = (file) => { if (!file || !existsSync(file)) stop(`The file ${file} does not exist`); const b = readFileSync(file); return (b[0] === 0xff && b[1] === 0xfe ? b.toString('utf16le') : b.toString('utf8')).replace(/^\uFEFF/, ''); };
const json = (file) => { try { return JSON.parse(text(file)); } catch (error) { return stop(`${file}: not valid JSON, ${error.message}`); } };

const inventory = json(all('inventory')[0]);
if (inventory.format !== 1) stop(`The format ${inventory.format} of the inventory is not known. Update nocms and nocms-google-search-console`);
const MIN = Number(all('min')[0] ?? 50);
if (!(MIN >= 1)) stop('--min must be a number from 1 on');

// --- Data ---
// Exports have translated headings, but always the same order: clicks, impressions, click rate, position. With a comparison, each of them twice
function csv(file) {
  const rows = [];
  let row = [''];
  let quoted = false;
  const source = text(file);
  const separator = source.split('\n')[0].includes('\t') ? '\t' : ',';
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (quoted) { if (c !== '"') row[row.length - 1] += c; else if (source[i + 1] === '"') { row[row.length - 1] += '"'; i++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === separator) row.push('');
    else if (c === '\n') { rows.push(row); row = ['']; } else if (c !== '\r') row[row.length - 1] += c;
  }
  if (row.length > 1) rows.push(row);
  const [, ...body] = rows.filter((r) => r.length > 1);
  const whole = (v) => Number(v.replace(/[.,\s\u00a0\u202f](?=\d{3}(\D|$))/g, ''));
  const decimal = (v) => (v.trim() === '' ? undefined : Number(v.replace(',', '.')));
  const wrong = () => stop(`${file}: this does not look like an export of the performance report. Expected are clicks, impressions, click rate and position`);
  const rates = body.length ? body[0].flatMap((v, i) => (/%\s*$/.test(v) ? [i] : [])) : [];
  if (body.length && !['3', '5,6'].includes(rates.join())) wrong();
  const twice = rates.length === 2;
  return body.map((r) => {
    const values = (clicks, impressions, position) => ({ key: r[0], clicks: whole(r[clicks]), impressions: whole(r[impressions]), position: decimal(r[position]) });
    const result = twice ? [values(1, 3, 7), values(2, 4, 8)] : [values(1, 2, 4)];
    if (result.some((v) => !Number.isFinite(v.clicks) || !Number.isFinite(v.impressions))) wrong();
    return result;
  });
}
const sets = all('data').map(json);
for (const d of sets) if (d.format !== 1) stop('The format of the data is not known');
if (all('pages').length || all('queries').length || all('page-queries', 2).length) {
  const [start, end] = (all('period')[0] ?? '').split('..');
  const set = { format: 1, property: 'export', source: 'export', current: { start, end, pages: [], queries: [], alone: [] }, previous: { pages: [], queries: [], alone: [] }, inspected: [], cut: [] };
  const add = (file, list, make) => { for (const [now, before] of csv(file)) { set.current[list].push(make(now)); if (before) { set.compared = true; set.previous[list].push(make(before)); } } };
  for (const f of all('pages')) add(f, 'pages', ({ key, ...v }) => ({ page: key, ...v }));
  for (const f of all('queries')) add(f, 'alone', ({ key, ...v }) => ({ query: key, ...v }));
  for (const [page, f] of all('page-queries', 2)) add(f, 'queries', ({ key, ...v }) => ({ page, query: key, ...v }));
  if (set.current.pages.some((r) => !URL.canParse(r.page))) stop('The file for --pages contains no addresses. Export the tab with the pages');
  for (const list of ['pages', 'alone']) if (set.current[list].length >= 1000) set.cut.push(`${list === 'pages' ? 'pages' : 'queries'}: an export has at most 1,000 rows`);
  sets.push(set);
}
if (!sets.length) stop('Needs --data, --pages, --queries or --page-queries');
const compared = sets.some((d) => d.source === 'api' ? d.previous.pages.length : d.compared);

// --- Addresses ---
// www, http, a slash at the end, a fragment or parameters do not make another page
const keyOf = (url) => {
  let u;
  try { u = new URL(url); } catch { return null; }
  let p = u.pathname.replace(/\/index\.html$/, '/').replace(/(.)\/$/, '$1');
  try { p = decodeURI(p); } catch { /* as it is */ }
  return u.hostname.replace(/^www\./, '') + p;
};
const hostOf = (url) => new URL(url).hostname.replace(/^www\./, '');
const own = new Set([...inventory.domains, ...inventory.forwarded].map(hostOf));
const pages = new Map();
for (const p of inventory.pages) pages.set(keyOf(p.url), { ...p, isPage: true });
for (const l of inventory.lists) if (!pages.has(keyOf(l.url))) pages.set(keyOf(l.url), { ...l, title: `${l.kind} ${l.id}`, index: true });
const hidden = new Map(inventory.unpublished.map((p) => [keyOf(p.url), p]));
const rules = new Map(inventory.redirects.map((r) => [keyOf(r.from), r]));

const sum = (rows, key) => {
  const result = new Map();
  for (const r of rows) {
    const k = key(r);
    if (k === null) continue;
    const s = result.get(k) ?? { ...r, clicks: 0, impressions: 0, weight: 0, seen: 0 };
    s.clicks += r.clicks; s.impressions += r.impressions;
    if (Number.isFinite(r.position)) { s.weight += r.position * r.impressions; s.seen += r.impressions; }
    s.position = s.seen ? s.weight / s.seen : undefined;
    result.set(k, s);
  }
  return result;
};
const gather = (time) => {
  const list = (name) => sets.flatMap((d) => d[time][name] ?? []);
  return { pages: sum(list('pages').length ? list('pages') : list('queries'), (r) => keyOf(r.page)), pairs: sum(list('queries'), (r) => { const k = keyOf(r.page); return k && `${k}\n${r.query}`; }), alone: sum(list('alone'), (r) => r.query) };
};
const now = gather('current');
const before = gather('previous');
const pairs = [...now.pairs].map(([k, r]) => ({ ...r, key: k.split('\n')[0] }));
const totalOf = (time) => sets.map((d) => d[time].total ?? [...sum(d[time].pages.length ? d[time].pages : d[time].alone ?? [], () => 'all').values()][0] ?? { clicks: 0, impressions: 0 }).reduce((a, b) => ({ clicks: a.clicks + b.clicks, impressions: a.impressions + b.impressions }), { clicks: 0, impressions: 0 });

// --- What stands out ---
const show = (v) => `"${String(v).replace(/[\p{Cc}\p{Cf}]+/gu, ' ').slice(0, 120)}"`; // written by strangers
const place = (v) => (Number.isFinite(v) ? v.toFixed(1) : '?');
const rate = (r) => `${((100 * r.clicks) / (r.impressions || 1)).toFixed(1)} %`;
const numbers = (r) => `${r.impressions} impressions, ${r.clicks} clicks, position ${place(r.position)}`;
const letters = (t) => String(t ?? '').normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '').toLowerCase();
const found = []; // { kind, subject, weight, text }
const add = (kind, subject, weight, line) => found.push({ kind, subject, weight, text: line });
const group = (list, key) => { const m = new Map(); for (const r of list) { const k = key(r); if (m.has(k)) m.get(k).push(r); else m.set(k, [r]); } return m; };
const byPage = group(pairs, (r) => r.key);
const brand = letters(inventory.name).length >= 4 ? letters(inventory.name) : null;
const branded = (q) => Boolean(brand && letters(q).includes(brand));

// Addresses in the search that the website does not have
const elsewhere = { files: 0, hosts: new Set() };
for (const [key, r] of now.pages) {
  if (pages.has(key)) continue;
  if (!own.has(key.split('/')[0])) { elsewhere.hosts.add(key.split('/')[0]); continue; }
  if (/\.(?!html?$)[a-z0-9]{2,5}$/i.test(key)) { elsewhere.files++; continue; }
  const rule = rules.get(key);
  const p = hidden.get(key);
  if (rule) { if (r.impressions >= MIN) add('old-address', r.page, r.impressions, `${numbers(r)}. There is a rule for it (${rule.status}${rule.to ? ` to ${rule.to}` : ''}), so check on the server whether it takes effect. After a recent change, this is normal for some weeks`); }
  else add('unknown-address', r.page, r.impressions, `${numbers(r)}. ${p ? `Belongs to ${p.where}, which is unpublished` : 'Not made by NoCMS, and there is no rule for it. Look first whether it is still online'}`);
}

// Public pages nobody saw
const starts = sets.map((d) => d.current.start).filter(Boolean).sort();
const start = starts.length ? Date.parse(starts.at(-1)) : undefined;
const listed = inventory.pages.filter((p) => p.index && !p.shownFrom && keyOf(p.canonical) === keyOf(p.url));
const partly = sets.some((d) => d.cut?.length) || !now.pages.size;
const covered = (url) => sets.some((d) => d.source !== 'api' || (d.property.startsWith('sc-domain:') ? `.${new URL(url).hostname}`.endsWith(`.${d.property.slice(10)}`) : url.startsWith(d.property)));
const outside = listed.filter((p) => !covered(p.url));
const invisible = partly ? [] : listed.filter((p) => covered(p.url) && !now.pages.has(keyOf(p.url)) && !(start && Date.parse(p.firstPublished) > start));
const tooNew = partly ? [] : listed.filter((p) => covered(p.url) && !now.pages.has(keyOf(p.url)) && start && Date.parse(p.firstPublished) > start);
const unmanaged = found.filter((f) => f.kind === 'unknown-address').reduce((n, f) => n + f.weight, 0);
for (const p of invisible) { const old = before.pages.get(keyOf(p.url)); add('invisible', p.url, old?.impressions ?? 0, `${show(p.title)}, first published ${p.firstPublished?.slice(0, 10)}. Not shown in the search at all${old ? `, before: ${numbers(old)}` : ''}`); }
if (args.includes('--inspect-list')) { console.log(invisible.map((p) => p.url).join('\n')); process.exit(0); }

for (const [key, r] of now.pages) { const p = pages.get(key); if (p?.index === false) add('noindex', p.url, r.impressions, `${show(p.title)}: ${numbers(r)}, although it is "noindex". After a recent change, this is normal for some weeks`); }

// Fewer clicks than other pages of this website get at the same position. There is no generally normal click rate
const rows = pairs.length ? pairs : [...now.pages].map(([key, r]) => ({ ...r, key }));
const places = group(rows.filter((r) => r.position < 10.5 && !branded(r.query ?? '')), (r) => Math.max(1, Math.round(r.position)));
const expected = new Map();
const plus = (a, r) => { a.clicks += r.clicks; a.impressions += r.impressions; return a; };
for (const list of places.values()) {
  const each = [...group(list, (r) => r.key)].map(([key, own]) => [key, own.reduce(plus, { clicks: 0, impressions: 0 })]);
  const total = each.reduce((a, [, r]) => plus(a, r), { clicks: 0, impressions: 0 });
  for (const [key, r] of each) {
    const seen = total.impressions - r.impressions;
    if (each.length < 4 || seen < 500) continue;
    const e = expected.get(key) ?? { clicks: 0, normal: 0, impressions: 0 };
    plus(e, r); e.normal += (r.impressions * (total.clicks - r.clicks)) / seen;
    expected.set(key, e);
  }
}
for (const [key, e] of expected) { const p = pages.get(key); if (p?.isPage && e.impressions >= MIN && e.normal >= 5 && e.clicks < e.normal / 2) add('few-clicks', p.url, e.normal - e.clicks, `${show(p.title)}: ${e.clicks} clicks from ${e.impressions} impressions on the first page of results. Other pages of this website would get about ${Math.round(e.normal)} there`); }

// Queries just behind the first results
for (const [key, list] of byPage) {
  const p = pages.get(key);
  if (!p?.isPage) continue;
  const near = list.filter((r) => r.position >= 7.5 && r.position <= 20 && r.impressions >= MIN).sort((a, b) => b.impressions - a.impressions);
  if (near.length) add('nearly-there', p.url, near.reduce((n, r) => n + r.impressions, 0), `${show(p.title)}: ${near.slice(0, 5).map((r) => `${show(r.query)} (${numbers(r)})`).join('; ')}`);
  // Queries with words the page does not contain
  const content = letters([p.title, p.seoTitle, p.abstract, p.seoDescription, p.searchIntent, p.text].join(' '));
  const missing = list.filter((r) => r.impressions >= MIN && !branded(r.query)).map((r) => ({ ...r, words: r.query.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 4 && !content.includes(letters(w))) })).filter((r) => r.words.length).sort((a, b) => b.impressions - a.impressions);
  if (missing.length) add('other-words', p.url, missing.reduce((n, r) => n + r.impressions, 0), `${show(p.title)}: ${missing.slice(0, 5).map((r) => `${show(r.query)} (${numbers(r)}), not in the text: ${r.words.map(show).join(', ')}`).join('; ')}`);
}

// Several pages of one language for the same query
const byQuery = group(pairs.filter((r) => pages.has(r.key) && !branded(r.query)), (r) => r.query);
const rivals = new Map();
for (const [q, list] of byQuery) {
  for (const l of new Set(list.map((r) => pages.get(r.key).language))) {
    const same = list.filter((r) => pages.get(r.key).language === l);
    const total = same.reduce((n, r) => n + r.impressions, 0);
    const strong = same.filter((r) => r.impressions >= total * 0.2 && r.impressions >= MIN / 2).sort((a, b) => b.impressions - a.impressions);
    if (total < MIN || strong.length < 2) continue;
    const id = strong.map((r) => pages.get(r.key).url).sort().join(' + ');
    const entry = rivals.get(id) ?? { weight: 0, queries: [] };
    entry.weight += total; entry.queries.push({ q, total, strong });
    rivals.set(id, entry);
  }
}
for (const [id, e] of rivals) add('same-query', id, e.weight, e.queries.sort((a, b) => b.total - a.total).slice(0, 5).map(({ q, strong }) => `${show(q)}: ${strong.map((r) => `${pages.get(r.key).isPage ? show(pages.get(r.key).title) : `the page of the ${pages.get(r.key).title}`} ${numbers(r)}`).join(' / ')}`).join('; '));

// Fewer clicks than before, by more than chance explains
if (compared) {
  for (const [key, old] of before.pages) {
    const p = pages.get(key);
    const r = now.pages.get(key) ?? { clicks: 0, impressions: 0 };
    if (!p || old.clicks < 10 || r.clicks > old.clicks * 0.7 || old.clicks - r.clicks < 2 * Math.sqrt(old.clicks + r.clicks)) continue;
    const why = [r.impressions < old.impressions * 0.8 && 'shown less often', r.position - old.position > 1 && 'further down', r.impressions >= old.impressions * 0.8 && !(r.position - old.position > 1) && 'shown as often at about the same position, but clicked less'].filter(Boolean).join(', ');
    add('decline', p.url, old.clicks - r.clicks, `${show(p.title)}: ${old.clicks} → ${r.clicks} clicks, ${old.impressions} → ${r.impressions} impressions, position ${place(old.position)} → ${place(r.position)}: ${why || 'less in every respect'}. Last changed ${p.lastModified?.slice(0, 10) ?? 'unknown'}`);
  }
}

// State in the index
for (const i of sets.flatMap((d) => d.inspected ?? [])) {
  const p = pages.get(keyOf(i.url));
  const wrong = [i.verdict !== 'PASS' && `not in the index: ${show(i.coverageState ?? i.verdict ?? 'unknown')}`, i.pageFetchState && !['SUCCESSFUL', 'PAGE_FETCH_STATE_UNSPECIFIED'].includes(i.pageFetchState) && `Google could not load it: ${i.pageFetchState}`, i.robotsTxtState === 'DISALLOWED' && 'blocked by robots.txt',
    p && i.googleCanonical && keyOf(i.googleCanonical) !== keyOf(p.canonical) && `Google counts another address: ${show(i.googleCanonical)}`, i.richResults === 'FAIL' && 'mistakes in the structured data',
    p?.lastModified && i.lastCrawlTime && Date.parse(i.lastCrawlTime) < Date.parse(p.lastModified) && `Google has not seen the last change yet, last visit ${i.lastCrawlTime.slice(0, 10)}`].filter(Boolean);
  if (wrong.length) add('index', i.url, i.verdict === 'PASS' ? 1 : 2, wrong.join('. '));
}

// --- What the user has decided before ---
const settingsFile = all('settings')[0];
const settings = settingsFile && existsSync(settingsFile) ? json(settingsFile) : {};
const decided = settings.decisions ?? [];
if (!Array.isArray(decided)) stop(`${settingsFile}: "decisions" must be a list`);
const problems = decided.flatMap((d, i) => [!['done', 'declined', 'later'].includes(d.decision) && `entry ${i + 1}: "decision" must be "done", "declined" or "later"`, !d.subject && `entry ${i + 1}: "subject" is missing`, !/^\d{4}-\d\d-\d\d$/.test(d.date ?? '') && `entry ${i + 1}: "date" must be a day such as 2027-01-31`, d.decision === 'later' && !/^\d{4}-\d\d-\d\d$/.test(d.until ?? '') && `entry ${i + 1}: "later" needs "until", a day`].filter(Boolean));
if (problems.length) stop(`${settingsFile}:\n${problems.map((p) => `- ${p}`).join('\n')}`);
const today = new Date().toISOString().slice(0, 10);
const subjectKey = (s) => s.split(' + ').map((u) => keyOf(u) ?? u).sort().join(' + ');
const silenced = (f) => decided.some((d) => d.finding === f.kind && subjectKey(d.subject) === subjectKey(f.subject) && (d.decision === 'declined' || (d.decision === 'later' && d.until > today)));

// --- Output ---
const KINDS = {
  index: 'State in the index of Google', 'unknown-address': 'In the search, but not among the content of NoCMS', 'old-address': 'Old addresses still in the search', noindex: 'In the search, although it should not be', decline: 'Fewer clicks than before',
  'few-clicks': 'Seen, but rarely clicked', 'nearly-there': 'Close to the first results', 'same-query': 'Several pages for the same query', 'other-words': 'Found with words the page does not contain', invisible: 'Public, but not shown in the search',
};
const total = totalOf('current');
const earlier = totalOf('previous');
const single = all('page')[0];
if (single) {
  const key = keyOf(single);
  const p = pages.get(key);
  console.log(`${single}\n${p ? `${show(p.title)}, ${p.where ?? p.kind}\nPurpose: ${p.searchIntent ? show(p.searchIntent) : 'no "searchIntent"'}` : 'Not part of this website'}`);
  console.log(`Now: ${now.pages.has(key) ? numbers(now.pages.get(key)) : 'not shown'}${compared ? `\nBefore: ${before.pages.has(key) ? numbers(before.pages.get(key)) : 'not shown'}` : ''}\n\nQueries:`);
  for (const r of (byPage.get(key) ?? []).sort((a, b) => b.impressions - a.impressions).slice(0, args.includes('--all') ? undefined : 40)) console.log(`- ${show(r.query)}: ${numbers(r)}`);
  console.log('\nFindings:');
  for (const f of found) if (f.subject.split(' + ').some((u) => keyOf(u) === key)) console.log(`- ${f.kind}: ${f.text}`);
  process.exit(0);
}
for (const d of sets) console.log(`${d.property}: ${d.current.start ? `${d.current.start} to ${d.current.end}` : 'period not known'}${d.previous.start ? `, compared with ${d.previous.start} to ${d.previous.end}` : ''}`);
console.log(`${total.clicks} clicks, ${total.impressions} impressions${compared ? `. Before: ${earlier.clicks} clicks, ${earlier.impressions} impressions` : ''}`);
if (!sets.some((d) => d.current.total)) console.log('These sums are added up over the pages. The Search Console shows less if several pages were seen in one search.');
if (unmanaged >= 0.1 * total.impressions && unmanaged) console.log(`${Math.round((100 * unmanaged) / total.impressions)} % of the impressions belong to addresses NoCMS does not manage, see unknown-address`);
console.log(`${listed.length} pages for the search, ${listed.filter((p) => now.pages.has(keyOf(p.url))).length} of them were shown`);
if (total.impressions < 500) console.log('Note: this is very little data. Single numbers say hardly anything, so suggest no changes to texts because of them.');
if (tooNew.length) console.log(`Note: ${tooNew.length} pages were first published within the period and not shown yet, so it is too early to judge them`);
for (const d of sets) if (d.cut?.length) console.log(`Note: the data is not complete (${d.cut.join(', ')}), so pages without data are not named.`);
if (!pairs.length) console.log('Note: there is no data that connects queries with pages. So nothing can be said about queries close to the first results, about missing words, and about several pages for one query.');
else if (now.pages.size) { const named = pairs.reduce((n, r) => n + r.clicks, 0); const clicks = [...now.pages.values()].reduce((n, r) => n + r.clicks, 0); if (clicks) console.log(`Note: Google names the queries for ${Math.round((100 * Math.min(named, clicks)) / clicks)} % of the clicks. It leaves out rare ones to protect the people who searched.`); }
if (outside.length) console.log(`Note: ${outside.length} pages belong to none of the properties, such as ${outside[0].url}`);
if (elsewhere.hosts.size) console.log(`Note: other hosts in the data, left out: ${[...elsewhere.hosts].slice(0, 5).join(', ')}`);
if (now.alone.size && !pairs.length) { console.log('\n## Most frequent queries'); for (const r of [...now.alone.values()].sort((a, b) => b.impressions - a.impressions).slice(0, args.includes('--all') ? undefined : 40)) console.log(`- ${show(r.query)}: ${numbers(r)}`); }
let quiet = 0;
for (const [kind, title] of Object.entries(KINDS)) {
  const list = found.filter((f) => f.kind === kind).filter((f) => !silenced(f) || (quiet++, false)).sort((a, b) => b.weight - a.weight || a.subject.localeCompare(b.subject));
  if (!list.length) continue;
  const shown = args.includes('--all') ? list : list.slice(0, 15);
  console.log(`\n## ${title} (${kind}): ${list.length}`);
  for (const f of shown) console.log(`- ${f.subject}: ${f.text}`);
  if (shown.length < list.length) console.log(`- … and ${list.length - shown.length} more, see --all`);
}
const done = decided.filter((d) => d.decision === 'done');
if (done.length) {
  console.log('\n## What was done before');
  for (const d of done) {
    for (const u of d.subject.split(' + ')) {
      const r = now.pages.get(keyOf(u));
      const old = before.pages.get(keyOf(u));
      const when = !sets[0].current.start ? 'the period is not known' : d.date < (sets[0].previous.start ?? sets[0].current.start) ? 'both periods are after the change' : d.date >= sets[0].current.end ? 'too early to see an effect' : d.date > sets[0].current.start ? 'the change is within the period, so the numbers are mixed' : 'the change is between the periods, or in the earlier one';
      console.log(`- ${u}, ${d.date}${d.note ? `, ${d.note}` : ''}: ${old ? numbers(old) : 'not shown'} → ${r ? numbers(r) : 'not shown'} (${when})`);
    }
  }
}
if (quiet) console.log(`\n${quiet} findings are left out, because the user has declined or postponed them.`);
if (!found.length) console.log('\nNothing stands out.');
