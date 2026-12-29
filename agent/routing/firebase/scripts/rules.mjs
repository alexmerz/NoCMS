// Creates the rules for Firebase Hosting described in ROUTING.md. Changes nothing online, needs no packages.
//
//   node rules.mjs <directory of the website> --out <file>
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const out = args.includes('--out') ? args.splice(args.indexOf('--out'), 2)[1] : null;
const fail = (text) => { console.error(`ERROR: ${text}`); process.exit(1); };
if (!args[0] || !out) fail('Needed: <directory of the website> --out <file>');
const json = (name, fallback) => (existsSync(path.join(args[0], name)) || fallback === undefined ? JSON.parse(readFileSync(path.join(args[0], name), 'utf8').replace(/^\uFEFF/, '')) : fallback);

const config = json('data/site.json');
const rules = json('data/redirects.json', []);
const base = config.baseUrl.replace(/\/$/, '');
const list = config.domains ?? [];
for (const url of [base, ...list.map((d) => d.url)]) if (!/^https:\/\/[A-Za-z0-9.-]+$/.test(url)) fail(`data/site.json: this address is not possible with Firebase Hosting: ${url}`);
const websites = [{ url: base, primary: config.defaultLanguage }, ...list.filter((d) => d.use === 'website').map((d) => ({ url: d.url, primary: d.languages[0], languages: d.languages }))];
const homeOf = (address) => websites.find((d) => d.languages?.includes(address.split('/')[0])) ?? websites[0];
const asFile = config.urlStyle === 'file';
const urlOf = (address) => {
  const d = homeOf(address);
  if (address === d.primary && (config.rootPage ?? 'primary') === 'primary') return `${d.url}/`;
  return asFile && address.includes('/') ? `${d.url}/${address}.html` : `${d.url}/${address}/`;
};
const NAME = /^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/;
const check = (address, where) => (NAME.test(address ?? '') ? address : fail(`${where}: address not supported: ${address}`));
const exact = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const gone = config.routingSettings?.gone;
if (gone && !(gone.service && gone.region)) fail('data/site.json: "gone" in "routingSettings" needs "service" and "region"');

const result = {};
const notes = [];
const redirect = (regex, destination, type = 301) => ({ regex, destination, type });
const elsewhere = (url) => Object.keys(config.languages).filter((l) => homeOf(l).url !== url).map((l) => redirect(`^/(${exact(l)}(/.*)?)$`, `${homeOf(l).url}/:1`));

for (const d of websites) result[new URL(d.url).host] = { redirects: [], rewrites: [] };
for (const { from, to, status = 301 } of rules) {
  const where = 'data/redirects.json';
  check(from, where);
  const target = result[new URL(homeOf(from).url).host];
  const regex = asFile && from.includes('/') ? `^/${exact(from)}\\.html$` : `^/${exact(from)}(/|/index\\.html)?$`;
  if (status === 410) {
    if (to) fail(`${where}: status 410 must not have a new address: ${from}`);
    if (gone) target.rewrites.push({ regex, run: { serviceId: gone.service, region: gone.region } });
    else notes.push(`${from}: 404 instead of 410`);
    continue;
  }
  const type = { 301: 301, 302: 302, 307: 302, 308: 301 }[status] ?? fail(`${where}: status not supported: ${status} for ${from}`);
  if (type !== status) notes.push(`${from}: ${type} instead of ${status}`);
  target.redirects.push(redirect(regex, urlOf(check(to, where)), type));
}
for (const d of websites) result[new URL(d.url).host].redirects.push(...elsewhere(d.url));
for (const d of list.filter((x) => x.use === 'redirect')) {
  result[new URL(d.url).host] = { redirects: [redirect('^/$', urlOf(check(d.to ?? config.defaultLanguage, 'data/site.json'))), ...elsewhere(base), redirect('^/(.*)$', `${base}/:1`)], rewrites: [] };
}
writeFileSync(out, `${JSON.stringify(result, null, 2)}\n`);
for (const [host, r] of Object.entries(result)) console.log(`${host}: ${r.redirects.length} redirects, ${r.rewrites.length} with status 410`);
if (notes.length) console.log(`Different from how it is stored:\n${notes.map((n) => `- ${n}`).join('\n')}`);
