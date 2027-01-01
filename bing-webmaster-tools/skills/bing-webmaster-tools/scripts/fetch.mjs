// Reads data from the Bing Webmaster Tools and stores it in one file. Only reads there, needs no packages.
// It uses the login of the user that access.mjs has stored, and sends it to nobody but Bing.
//
//   node fetch.mjs --list                          which websites the user can see
//   node fetch.mjs --site <website> --out <file>   performance of the last 28 days, and of the 28 days before
//
//   --days <number>     another length of the periods, in whole weeks. Bing itself decides how far back its data goes
//   --pages <number>    for how many pages the queries are read, the ones shown most often first. Default: 100
//   --inspect <file>    also asks when Bing has last visited the addresses in this file, one per line
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { accessToken, Stop } from './access.mjs';

const args = process.argv.slice(2);
const option = (name) => { const i = args.indexOf(`--${name}`); return i < 0 ? undefined : args[i + 1]; };
const stop = (text) => { throw new Stop(text); };
// Never process.exit after a request: Node.js can crash then on Windows, and the exit code gets lost
process.on('uncaughtException', (error) => { console.error(error instanceof Stop ? error.message : error); process.exitCode = 2; });

const site = option('site');
const out = option('out') && path.resolve(option('out'));
const days = Number(option('days') ?? 28);
const most = Number(option('pages') ?? 100);
if (!args.includes('--list') && !(site && out)) stop('Needs --list, or --site and --out');
if (!Number.isInteger(days / 7) || days < 7) stop('--days must be a multiple of 7, because Bing counts queries and pages by the week');
if (!Number.isInteger(most) || most < 0 || most > 1000) stop('--pages must be a whole number from 0 to 1000');
// Search queries of visitors do not belong into the website: they would get into its history, and perhaps into a public repository
for (let d = out && path.dirname(out); d; d = path.dirname(d) === d ? null : path.dirname(d)) if (existsSync(path.join(d, 'data/site.json'))) stop(`--out must be outside of the website ${d}`);
if (out && !existsSync(path.dirname(out))) stop(`The directory ${path.dirname(out)} does not exist`);
if (args.includes('--inspect') && !existsSync(option('inspect') ?? '')) stop('The file for --inspect does not exist');
const inspect = option('inspect') ? readFileSync(option('inspect'), 'utf8').split(/\r?\n/).map((l) => l.trim()).filter(Boolean) : [];

// Codes of Bing: 4 and 5 too many requests, 11 not found, 13 and 14 no right
const HINTS = { 3: 'The login is not valid any more. The user has to log in again.', 4: 'Too many requests. Wait, and continue later.', 5: 'Too many requests. Wait, and continue later.', 11: 'Not found. Take the name of the website exactly from --list.', 13: 'The user has no right to do this.', 14: 'The user has no access to this website, or it is not verified. Take its name exactly from --list.' };
const token = await accessToken();
const wait = (seconds) => new Promise((r) => { setTimeout(r, seconds * 1000); });
class Busy extends Stop {}
// The addresses are sent as they are: with quotation marks, as in the documentation of Microsoft, Bing refuses them
async function call(method, parameters = {}, allowed = []) {
  let pauses = 0;
  for (let attempt = 1; ; attempt++) {
    let answer;
    let text;
    try {
      answer = await fetch(`https://www.bing.com/webmaster/api.svc/json/${method}?${new URLSearchParams(parameters)}`, { redirect: 'error', headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(60000) });
      text = await answer.text();
    } catch (error) { if (attempt < 3) continue; stop(`Bing cannot be reached: ${error.message}`); }
    let data;
    try { data = JSON.parse(text); } catch { /* reported below */ }
    if (answer.ok && data && 'd' in data) return data.d;
    if (answer.status >= 500 && attempt < 3) { await wait(attempt); continue; }
    if ([4, 5].includes(data?.ErrorCode)) {
      if (pauses === 5) throw new Busy(`${method}: ${HINTS[4]}`);
      pauses++; console.error(`Bing asks for a pause, going on in ${pauses * 10} seconds`); await wait(pauses * 10); attempt = 0; continue;
    }
    if (allowed.includes(data?.ErrorCode)) return null;
    stop(`${method}: ${answer.status} ${data?.ErrorCode ?? ''} ${data?.Message ?? ''}\n${HINTS[data?.ErrorCode] ?? (answer.status === 401 ? HINTS[3] : '')}`.trim());
  }
}
// One after the other with a gap, because Bing soon refuses more. Returns how many are left if it does so for good: what was read until then is kept
async function each(list, work) {
  for (const [i, item] of list.entries()) {
    try { await work(item); } catch (error) { if (error instanceof Busy) return list.length - i; throw error; }
    await wait(1);
  }
  return 0;
}

// Bing writes times as /Date(1316156400000-0700)/, and means the day at that place
const DAY = 86400000;
const time = (v) => { const m = /^\/Date\((-?\d+)(?:([+-])(\d\d)(\d\d))?\)\/$/.exec(v ?? ''); return m ? { at: Number(m[1]), shift: m[2] ? (m[2] === '-' ? -1 : 1) * (Number(m[3]) * 60 + Number(m[4])) * 60000 : 0 } : undefined; };
const dayOf = (v) => { const t = time(v); return t && new Date(t.at + t.shift).toISOString().slice(0, 10); };
// For "never", Bing uses a day long ago
const moment = (v) => { const t = time(v); return t && t.at > Date.UTC(2000, 0, 1) ? new Date(t.at).toISOString() : undefined; };
const back = (day, n) => new Date(Date.parse(day) - n * DAY).toISOString().slice(0, 10);

if (args.includes('--list')) {
  const sites = (await call('GetUserSites')) ?? [];
  console.log(sites.map((s) => `${s.Url}  (${s.IsVerified ? 'verified' : 'not verified'})`).join('\n') || 'There is no website in the Bing Webmaster Tools of this user');
} else await read();

async function read() {
  const numbers = (r) => ({ day: dayOf(r.Date), clicks: r.Clicks, impressions: r.Impressions, position: r.AvgImpressionPosition > 0 ? r.AvgImpressionPosition : undefined });
  const pages = ((await call('GetPageStats', { siteUrl: site })) ?? []).map((r) => ({ page: r.Query, ...numbers(r) }));
  const alone = ((await call('GetQueryStats', { siteUrl: site })) ?? []).map((r) => ({ query: r.Query, ...numbers(r) }));
  const traffic = ((await call('GetRankAndTrafficStats', { siteUrl: site })) ?? []).map(numbers);
  if ([...pages, ...alone].some((r) => !r.day || !Number.isFinite(r.clicks) || !Number.isFinite(r.impressions)) || (pages.length && !pages.some((r) => URL.canParse(r.page)))) stop('Bing answers in a form this program does not know. Nothing was stored');

  // Count back from the newest day Bing names, so that the periods have the same number of weeks
  const known = [...new Set([...pages, ...alone].map((r) => r.day))].sort();
  const end = known.at(-1);
  const current = end ? { start: back(end, days - 1), end } : {};
  const previous = end ? { start: back(end, 2 * days - 1), end: back(end, days) } : {};
  const within = (period) => (r) => period.start && r.day >= period.start && r.day <= period.end;

  const order = new Map();
  for (const r of pages.filter(within({ start: previous.start, end }))) order.set(r.page, (order.get(r.page) ?? 0) + r.impressions);
  const chosen = [...order].sort((a, b) => b[1] - a[1]).map(([page]) => page);
  const queries = [];
  const unread = await each(chosen.slice(0, most), async (page) => { for (const r of (await call('GetPageQueryStats', { siteUrl: site, page })) ?? []) queries.push({ page, query: r.Query, ...numbers(r) }); });

  const inspected = [];
  let foreign = 0;
  const open = await each(inspect, async (url) => {
    const i = await call('GetUrlInfo', { siteUrl: site, url }, [7, 14]); // not an address of this website
    if (!i) { foreign++; return; }
    const [found, visited] = [moment(i.DiscoveryDate), moment(i.LastCrawledDate)];
    inspected.push({ url, known: Boolean(found || visited), status: i.HttpStatus || undefined, found, visited });
  });
  const issues = ((await call('GetCrawlIssues', { siteUrl: site })) ?? []).map((i) => ({ url: i.Url, status: i.HttpCode, issues: i.Issues, links: i.InLinks }));

  const part = (period) => ({ ...period, pages: pages.filter(within(period)), queries: queries.filter(within(period)), alone: alone.filter(within(period)), traffic: traffic.filter(within(period)) });
  const data = { format: 1, source: 'bing', site, first: known[0], current: part(current), previous: part(previous), inspected, issues, left: Math.max(0, chosen.length - most) + unread };
  writeFileSync(out, `${JSON.stringify(data)}\n`);
  console.log(end ? `${out}: ${current.start} to ${current.end} against ${previous.start} to ${previous.end}, ${chosen.length} addresses, ${queries.length} lines with address and query, ${issues.length} problems when crawling${inspect.length ? `, ${inspected.length} inspected` : ''}` : `${out}: Bing has no numbers for this website yet, ${issues.length} problems when crawling${inspect.length ? `, ${inspected.length} inspected` : ''}`);
  if (end) console.log(`The data of Bing begins on ${known[0]}, on ${known.length} different days`);
  if (foreign) console.log(`${foreign} addresses were not inspected, because Bing does not count them as part of this website`);
  if (open) console.log(`${open} addresses were not inspected, because Bing refused more requests. Continue later with the rest of the list`);
  if (data.left) console.log(`For ${data.left} addresses with fewer impressions, the queries were not read${unread ? ', because Bing refused more requests' : ', see --pages'}`);
}
