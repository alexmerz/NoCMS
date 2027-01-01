// Compares data of the Bing Webmaster Tools with the content of a NoCMS website. Changes nothing, needs no packages and no network.
//
//   node compare.mjs --inventory <file> --data <file from fetch.mjs> [--data <another website>]… [--settings <website>/config/bing-webmaster-tools.json]
//
//   --min <number>     from how many impressions on something is looked at. Default: 50
//   --all              shows everything instead of the 15 most important ones of each kind
//   --page <address>   everything about one page
//   --inspect-list     only prints addresses worth inspecting: public pages Bing does not name in its numbers
//
// It names facts and what stands out. What is behind it, and whether a change makes sense, is decided by Claude and the user.
import { existsSync, readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const stop = (text) => { console.error(text); process.exit(2); };
const all = (name) => args.flatMap((a, i) => (a === `--${name}` ? [args[i + 1]] : []));
const text = (file) => { if (!file || !existsSync(file)) stop(`The file ${file} does not exist`); return readFileSync(file, 'utf8').replace(/^\uFEFF/, ''); };
const json = (file) => { try { return JSON.parse(text(file)); } catch (error) { return stop(`${file}: not valid JSON, ${error.message}`); } };

const inventory = json(all('inventory')[0]);
if (inventory.format !== 1) stop(`The format ${inventory.format} of the inventory is not known. Update nocms and nocms-bing-webmaster-tools`);
const MIN = Number(all('min')[0] ?? 50);
if (!(MIN >= 1)) stop('--min must be a number from 1 on');

// --- Data ---
const sets = all('data').map(json);
if (!sets.length) stop('Needs --data');
for (const d of sets) if (d.format !== 1 || d.source !== 'bing') stop('The format of the data is not known. It must come from fetch.mjs of this module');
// Without numbers for the whole time before, every comparison with it would be wrong
const compared = sets.every((d) => d.previous.pages.length && d.first <= new Date(Date.parse(d.previous.start) + 6 * 86400000).toISOString().slice(0, 10));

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
const totalOf = (time) => [...(now.pages.size ? { current: now, previous: before }[time].pages : { current: now, previous: before }[time].alone).values()].reduce((a, r) => ({ clicks: a.clicks + r.clicks, impressions: a.impressions + r.impressions }), { clicks: 0, impressions: 0 });

// --- What stands out ---
const show = (v) => `"${String(v).replace(/[\p{Cc}\p{Cf}]+/gu, ' ').slice(0, 120)}"`; // written by strangers
const place = (v) => (Number.isFinite(v) ? v.toFixed(1) : '?');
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
const partly = !now.pages.size;
// Bing counts an address with and without www under the same website
const covered = (url) => sets.some((d) => `${keyOf(url)}/`.startsWith(`${keyOf(d.site).replace(/\/$/, '')}/`));
const outside = listed.filter((p) => !covered(p.url));
const unseen = listed.filter((p) => covered(p.url) && !now.pages.has(keyOf(p.url)) && !(start && Date.parse(p.firstPublished) > start));
const invisible = partly ? [] : unseen;
const tooNew = partly ? [] : listed.filter((p) => covered(p.url) && !now.pages.has(keyOf(p.url)) && start && Date.parse(p.firstPublished) > start);
const unmanaged = found.filter((f) => f.kind === 'unknown-address').reduce((n, f) => n + f.weight, 0);
for (const p of invisible) { const old = before.pages.get(keyOf(p.url)); add('invisible', p.url, old?.impressions ?? 0, `${show(p.title)}, first published ${p.firstPublished?.slice(0, 10)}. Not among the pages Bing names${old ? `, before: ${numbers(old)}` : ''}`); }
if (args.includes('--inspect-list')) { console.log(unseen.map((p) => p.url).join('\n')); process.exit(0); }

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

// Problems when Bing visits the website. The numbers of the kinds are added up by Bing
const ISSUES = { 1: 'is redirected (301)', 2: 'is redirected (302)', 4: 'not found or refused (4xx)', 8: 'error of the server (5xx)', 16: 'blocked by robots.txt', 32: 'Bing reports malware', 64: 'important address blocked by robots.txt', 128: 'the domain could not be resolved', 256: 'the server did not answer in time' };
for (const i of sets.flatMap((d) => d.issues ?? [])) {
  const key = keyOf(i.url);
  const rule = rules.get(key);
  const p = pages.get(key);
  const kinds = Object.keys(ISSUES).map(Number).filter((n) => i.issues & n);
  // Redirects are only wrong at the address a page really has, and an address removed on purpose has to be refused
  const wrong = kinds.filter((n) => (n <= 2 ? i.url === p?.url : !(n === 4 && rule && !rule.to)));
  if (!wrong.length && !(i.issues && !kinds.length)) continue;
  add('crawl', i.url, (p ? 1e6 : 0) + (i.links ?? 0), `${p ? `${show(p.title)}: ` : ''}${wrong.map((n) => ISSUES[n]).join(', ') || `problem ${i.issues} that this program does not know`}${i.status ? `, status ${i.status}` : ''}${i.links ? `, ${i.links} links lead there` : ''}. Solved problems can stay in the list for some days`);
}
for (const i of sets.flatMap((d) => d.inspected ?? [])) {
  const p = pages.get(keyOf(i.url));
  const wrong = [!i.known && 'Bing does not know this address', i.known && !i.visited && 'Bing knows this address, but names no visit', i.status >= 300 && `Bing got the status ${i.status}`, i.visited && p?.lastModified && Date.parse(i.visited) < Date.parse(p.lastModified) && `Bing has not seen the last change yet, last visit ${i.visited.slice(0, 10)}`].filter(Boolean);
  if (wrong.length) add('visit', i.url, i.visited ? 1 : 2, `${p ? `${show(p.title)}: ` : ''}${wrong.join('. ')}`);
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
  crawl: 'Problems when Bing visits the website', visit: 'Not visited by Bing, or not since the last change', 'unknown-address': 'In the search, but not among the content of NoCMS', 'old-address': 'Old addresses still in the search', noindex: 'In the search, although it should not be', decline: 'Fewer clicks than before',
  'few-clicks': 'Seen, but rarely clicked', 'nearly-there': 'Close to the first results', 'same-query': 'Several pages for the same query', 'other-words': 'Found with words the page does not contain', invisible: 'Public, but not in the numbers of Bing',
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
for (const d of sets) console.log(`${d.site}: ${d.current.start ? `${d.current.start} to ${d.current.end}${compared ? `, compared with ${d.previous.start} to ${d.previous.end}` : ''}` : 'no numbers yet'}`);
console.log(`${total.clicks} clicks, ${total.impressions} impressions, added up over the ${now.pages.size ? 'pages' : 'queries'} Bing names${compared ? `. Before: ${earlier.clicks} clicks, ${earlier.impressions} impressions` : ''}`);
const traffic = sets.flatMap((d) => d.current.traffic ?? []).reduce((a, r) => ({ clicks: a.clicks + r.clicks, impressions: a.impressions + r.impressions }), { clicks: 0, impressions: 0 });
if (traffic.impressions) console.log(`In everything of Bing, also chat, images, videos and news: ${traffic.clicks} clicks, ${traffic.impressions} impressions`);
if (!compared && now.pages.size) console.log('Note: the data of Bing does not cover the time before completely, so nothing is compared with it.');
if (unmanaged >= 0.1 * total.impressions && unmanaged) console.log(`${Math.round((100 * unmanaged) / total.impressions)} % of the impressions belong to addresses NoCMS does not manage, see unknown-address`);
console.log(`${listed.length} pages for the search, ${listed.filter((p) => now.pages.has(keyOf(p.url))).length} of them were shown`);
if (!total.impressions) console.log('Note: Bing has no numbers yet. With a new website, this needs some weeks.');
else if (total.impressions < 500) console.log('Note: this is very little data. Single numbers say hardly anything, so suggest no changes to texts because of them.');
if (tooNew.length) console.log(`Note: ${tooNew.length} pages were first published within the period and not shown yet, so it is too early to judge them`);
const left = sets.reduce((n, d) => n + (d.left ?? 0), 0);
if (left) console.log(`Note: for ${left} pages with few impressions the queries are not in the data`);
if (!pairs.length && total.impressions) console.log('Note: there is no data that connects queries with pages. So nothing can be said about queries close to the first results, about missing words, and about several pages for one query.');
if (outside.length) console.log(`Note: ${outside.length} pages do not belong to the website at Bing, such as ${outside[0].url}. So it is not judged whether they are missing. Their domain may have to be added there as well`);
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
      console.log(`- ${u}, ${d.date}${d.note ? `, ${d.note}` : ''}: ${!compared ? 'before not known' : old ? numbers(old) : 'not shown'} → ${r ? numbers(r) : 'not shown'} (${when})`);
    }
  }
}
if (quiet) console.log(`\n${quiet} findings are left out, because the user has declined or postponed them.`);
if (!found.length) console.log('\nNothing stands out.');
