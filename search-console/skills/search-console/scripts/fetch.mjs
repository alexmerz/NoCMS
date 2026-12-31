// Reads data from the Google Search Console and stores it in one file. Only reads there, needs no packages.
//
// The access token comes through standard input, so that it appears neither in the command nor in a file. It is only sent to Google.
//   <command that prints a token> | node fetch.mjs --list                                      which properties the user can see
//   <command that prints a token> | node fetch.mjs --property <property> --out <file>          performance of the last 28 days, and of the 28 days before
//
//   --days <number>          another length of the period
//   --against year           compare with the same weeks a year earlier instead of the days before
//   --inspect <file>         also asks for the state in the index of the addresses in this file, one per line. Google allows 2,000 a day for each property
//   --as <service account>   the token is a normal login to the Google Cloud. It is only used to get a token of this account that may do nothing but read the Search Console
//   --quota-project <id>     project in the Google Cloud that is used for the requests, if Google asks for one
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const option = (name) => { const i = args.indexOf(`--${name}`); return i < 0 ? undefined : args[i + 1]; };
// Never process.exit after a request: Node.js can crash then on Windows, and the exit code gets lost
class Stop extends Error {}
const stop = (text) => { throw new Stop(text); };
process.on('uncaughtException', (error) => { console.error(error instanceof Stop ? error.message : error); process.exitCode = 2; });

const property = option('property');
const out = option('out') && path.resolve(option('out'));
const days = Number(option('days') ?? 28);
const against = option('against') ?? 'before';
if (!args.includes('--list') && !(property && out)) stop('Needs --list, or --property and --out');
if (!Number.isInteger(days) || days < 1 || days > 240) stop('--days must be a whole number from 1 to 240');
if (!['before', 'year'].includes(against)) stop('--against can be "before" or "year"');
if (against === 'year' && days > 112) stop('With --against year, --days can be at most 112: Google keeps the data for about 16 months');
// Search queries of visitors do not belong into the website: they would get into its history, and perhaps into a public repository
for (let d = out && path.dirname(out); d; d = path.dirname(d) === d ? null : path.dirname(d)) if (existsSync(path.join(d, 'data/site.json'))) stop(`--out must be outside of the website ${d}`);
if (out && !existsSync(path.dirname(out))) stop(`The directory ${path.dirname(out)} does not exist`);
const inspect = option('inspect') ? readFileSync(option('inspect'), 'utf8').split(/\r?\n/).map((l) => l.trim()).filter(Boolean) : [];
if (inspect.length > 2000) stop(`${inspect.length} addresses to inspect, but Google allows 2,000 a day`);

let token = process.stdin.isTTY ? '' : readFileSync(0, 'utf8').trim();
if (!token || /\s/.test(token)) stop('No access token came through standard input');

const as = option('as');
if (args.includes('--as') && !/^[a-z0-9-]+@[a-z0-9.:-]+\.gserviceaccount\.com$/.test(as ?? '')) stop('--as needs the address of a service account, such as search-console@my-project.iam.gserviceaccount.com');

const HINTS = {
  401: 'The login is not valid or has expired. The user has to log in again.',
  403: 'Google does not allow this. Possible reasons: the login was not made for the scope webmasters.readonly, the account has no access to this property, the Search Console API is not activated in the project, or a quota is used up.',
  404: 'The property was not found. Take its name exactly from --list.',
  429: 'Too many requests. Wait 15 minutes. If it happens again, continue tomorrow.',
};
const AS = `The login could not get a token of ${as}. Possible reasons: the login has expired, the account does not exist, the user lacks the role Service Account Token Creator on it (a new role needs some minutes), or the IAM Service Account Credentials API is not activated in its project.`;
async function call(url, body, hint) {
  for (let attempt = 1; ; attempt++) {
    const headers = { authorization: `Bearer ${token}`, ...(body && { 'content-type': 'application/json' }), ...(option('quota-project') && { 'x-goog-user-project': option('quota-project') }) };
    let answer;
    try { answer = await fetch(url, { method: body ? 'POST' : 'GET', headers, body: body && JSON.stringify(body), signal: AbortSignal.timeout(60000) }); } catch (error) { if (attempt < 3) continue; stop(`Google cannot be reached: ${error.message}`); }
    if (answer.ok) return answer.json();
    if (answer.status >= 500 && attempt < 3) { await new Promise((r) => { setTimeout(r, attempt * 1000); }); continue; }
    const text = await answer.text();
    let reason = text.slice(0, 300);
    try { reason = JSON.parse(text).error.message; } catch { /* not JSON */ }
    stop(`${answer.status}: ${reason}\n${hint ?? HINTS[answer.status] ?? ''}`);
  }
}

if (as) {
  const { accessToken } = await call(`https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${as}:generateAccessToken`, { scope: ['https://www.googleapis.com/auth/webmasters.readonly'], lifetime: '3600s' }, AS);
  if (!accessToken) stop(AS);
  token = accessToken;
}

if (args.includes('--list')) {
  const { siteEntry = [] } = await call('https://www.googleapis.com/webmasters/v3/sites');
  console.log(siteEntry.map((s) => `${s.siteUrl}  (${s.permissionLevel})`).join('\n') || 'This account has no property in the Search Console');
} else await read();

async function read() {
  const LIMIT = 25000;
  const PARTS = 4;
  const cut = [];
  const query = (body) => call(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(property)}/searchAnalytics/query`, { type: 'web', ...body });
  async function rows(period, dimensions) {
    const all = [];
    for (let part = 0; part < PARTS; part++) {
      const { rows: found = [] } = await query({ startDate: period.start, endDate: period.end, dimensions, rowLimit: LIMIT, startRow: part * LIMIT });
      for (const { keys = [], clicks, impressions, position } of found) all.push({ ...Object.fromEntries(dimensions.map((d, i) => [d, keys[i]])), clicks, impressions, position });
      if (found.length < LIMIT) return all;
    }
    cut.push(`${dimensions.join(' and ')} from ${period.start}`);
    return all;
  }

  // The newest days are not final yet, so ask which one is the last with data
  const DAY = 86400000;
  const day = (t) => new Date(t).toISOString().slice(0, 10);
  const known = await rows({ start: day(Date.now() - 20 * DAY), end: day(Date.now()) }, ['date']);
  const end = known.length ? known.map((r) => r.date).sort().at(-1) : day(Date.now() - 3 * DAY);
  const back = (n) => day(Date.parse(end) - n * DAY);
  const current = { start: back(days - 1), end };
  const shift = against === 'year' ? 364 : days; // 52 weeks, so that the days of the week are the same
  const previous = { start: back(days - 1 + shift), end: back(shift) };

  const data = { format: 1, property, source: 'api', against, current, previous };
  for (const [name, period] of [['current', current], ['previous', previous]]) {
    const [total] = await rows(period, []);
    data[name] = { ...period, total: total ?? { clicks: 0, impressions: 0 }, pages: await rows(period, ['page']), queries: await rows(period, ['page', 'query']) };
  }
  data.cut = cut;

  data.inspected = [];
  const waiting = [...inspect];
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (waiting.length) {
      const url = waiting.shift();
      const { inspectionResult = {} } = await call('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', { inspectionUrl: url, siteUrl: property });
      data.inspected.push({ url, ...inspectionResult.indexStatusResult, richResults: inspectionResult.richResultsResult?.verdict });
    }
  }));

  writeFileSync(out, `${JSON.stringify(data)}\n`);
  console.log(`${out}: ${current.start} to ${current.end} against ${previous.start} to ${previous.end}, ${data.current.pages.length} addresses, ${data.current.queries.length} pairs of address and query${inspect.length ? `, ${data.inspected.length} inspected` : ''}`);
  if (cut.length) console.log(`Not complete, because there is more data than this program reads: ${cut.join(', ')}`);
}
