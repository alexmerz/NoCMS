// Prepares an upload to Firebase Hosting as described in BACKEND.md. Changes nothing online, needs no packages.
//
//   node prepare.mjs <website> --out <new directory> [--rules <file>] [--online <version>]…      copies the files, writes the configuration and shows the plan
//   node prepare.mjs <website> --out <directory> --record [--only <host>] [--version <version>]… after the upload: remembers what is online
//
// <version> is the name Firebase gives it, sites/<site>/versions/<id>, once for every site. --online: the one of the newest release, --version: the one just uploaded.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args.splice(args.indexOf(name), 2)[1] : null);
const [outArg, rulesFile, only] = [option('--out'), option('--rules'), option('--only')];
const record = args.includes('--record');
const fail = (text) => { console.error(`ERROR: ${text}`); process.exit(1); };
const versions = (name) => {
  const result = {};
  while (args.includes(name)) {
    const value = option(name);
    const [, id, version] = /(?:^|\/)sites\/([a-z0-9-]+)\/versions\/([A-Za-z0-9_-]+)$/.exec(value ?? '') ?? fail(`${name} needs sites/<site>/versions/<id>, not ${value}`);
    result[id] = version;
  }
  return result;
};
const [online, uploaded] = [versions('--online'), versions('--version')];
const site = args.find((a) => !a.startsWith('--'));
if (!site || !outArg) fail('Needed: <directory of the website> --out <directory>');
const root = path.resolve(site);
const out = path.resolve(outArg);
const within = (inner, outer) => { const r = path.relative(outer, inner); return !r.startsWith('..') && !path.isAbsolute(r); };
const json = (file) => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const hash = (data) => createHash('sha256').update(data).digest('hex');

// --- Settings ---
const config = json(path.join(root, 'data/site.json'));
const settings = config.backendSettings ?? {};
const ID = /^[a-z0-9][a-z0-9-]*$/;
for (const key of ['project', 'site']) if (!ID.test(settings[key] ?? '')) fail(`backendSettings: "${key}" is missing or not valid`);
if (!settings.storage) fail('backendSettings needs "storage". Ask the user for the place, "deploy/gcp-simple-firebase" is only a suggestion');
const storage = path.resolve(root, settings.storage.replace(/^~(?=[\\/])/, homedir()));
if (within(root, storage)) fail('"storage" must be a directory of its own, not the one of the website or one above it');
for (const name of ['www-public', 'www-domains', 'data', 'design', 'config', 'history', 'reports', '.git']) if (within(storage, path.join(root, name))) fail(`"storage" must not be in ${name}/`);
const base = new URL(config.baseUrl);
if (base.pathname !== '/') fail('"baseUrl" must not contain a path with Firebase Hosting');

const targets = [{ host: base.host, site: settings.site, directory: 'www-public' }];
for (const d of config.domains ?? []) {
  const { host } = new URL(d.url);
  const own = settings.domains?.[host]?.site;
  if (!ID.test(own ?? '')) fail(`backendSettings: "domains" needs a "site" for ${host}`);
  targets.push({ host, site: own, directory: d.use === 'website' ? `www-domains/${host}` : null });
}
const twice = targets.find((t, i) => targets.findIndex((x) => x.site === t.site) !== i);
if (twice) fail(`every domain needs a site of its own, ${twice.site} is used twice`);

for (const id of Object.keys({ ...online, ...uploaded })) if (!targets.some((t) => t.site === id)) fail(`${id} is no site of this website`);

const memoryFile = path.join(storage, 'gcp-simple-firebase.json');
const memory = existsSync(memoryFile) ? json(memoryFile) : { project: settings.project, sites: {} };
const known = memory.project === settings.project ? memory.sites : {};

// --- After the upload ---
if (record) {
  const prepared = json(path.join(out, 'prepared.json'));
  if (prepared.project !== settings.project) fail('the prepared directory belongs to another project');
  const done = prepared.sites.filter((s) => !only || s.host === only);
  if (!done.length) fail(`not prepared: ${only}`);
  const sites = { ...known };
  for (const s of done) sites[s.site] = { time: new Date().toISOString().replace(/\.\d+Z$/, 'Z'), ...(uploaded[s.site] && { version: uploaded[s.site] }), files: s.files, rules: s.rules };
  mkdirSync(storage, { recursive: true });
  if (!existsSync(path.join(storage, '.gitignore'))) writeFileSync(path.join(storage, '.gitignore'), '*\n');
  writeFileSync(`${memoryFile}.new`, `${JSON.stringify({ project: settings.project, sites }, null, 2)}\n`);
  renameSync(`${memoryFile}.new`, memoryFile);
  console.log(`Recorded: ${done.map((s) => s.host).join(', ')}`);
  for (const s of done) if (!uploaded[s.site]) console.log(`Note: without --version for ${s.site}, the next plan cannot tell whether something else was released since`);
  process.exit(0);
}

// --- Copy, configuration, plan ---
if (within(out, root)) fail('the directory in --out must be outside of the website');
if (existsSync(out) && readdirSync(out).length) fail('the directory in --out must be new or empty');
const rules = rulesFile ? json(path.resolve(rulesFile)) : {};
if (!rulesFile && (config.domains?.length || existsSync(path.join(root, 'data/redirects.json')))) console.log('Note: without --rules, no redirects are uploaded');
const lines = [];
const list = (title, names) => { lines.push(`  ${title}: ${names.length}`); for (const n of names) lines.push(`    ${n}`); };
const text = (r) => (r.run ? `${r.regex} -> 410 (${r.run.serviceId}, ${r.run.region})` : `${r.regex} -> ${r.type} ${r.destination}`);
const hosting = [];
const prepared = [];
for (const [i, t] of targets.entries()) {
  const folder = `site${i + 1}`;
  const to = path.join(out, folder);
  mkdirSync(to, { recursive: true });
  const files = {};
  if (t.directory) {
    const from = path.join(root, t.directory);
    if (!existsSync(path.join(from, 'index.html'))) fail(`${t.directory}/ has no index.html. Generate the website first`);
    for (const f of readdirSync(from, { recursive: true, withFileTypes: true })) {
      if (f.isDirectory() || ['.DS_Store', 'Thumbs.db', 'desktop.ini'].includes(f.name)) continue;
      const full = path.join(f.parentPath ?? f.path, f.name);
      const name = path.relative(from, full).replaceAll('\\', '/');
      if (!f.isFile()) fail(`${t.directory}/ contains a link: ${name}`);
      mkdirSync(path.dirname(path.join(to, name)), { recursive: true });
      copyFileSync(full, path.join(to, name));
      files[name] = hash(readFileSync(path.join(to, name)));
    }
  } else {
    const page = `<!DOCTYPE html><html lang="${config.defaultLanguage}"><title>${t.host}</title><meta name="robots" content="noindex"><a href="${config.baseUrl}">${base.host}</a></html>\n`;
    writeFileSync(path.join(to, '404.html'), page);
    files['404.html'] = hash(page);
    if (!rules[t.host]?.redirects?.length) fail(`${t.host} only redirects, but there are no rules for it. Create them with the routing module and name them in --rules`);
  }
  const { redirects = [], rewrites = [] } = rules[t.host] ?? {};
  hosting.push({ target: folder, public: folder, ignore: [], ...(redirects.length && { redirects }), ...(rewrites.length && { rewrites }) });
  const now = [...redirects, ...rewrites].map(text);
  prepared.push({ host: t.host, site: t.site, files, rules: now });

  const saved = known[t.site];
  const current = online[t.site];
  const other = saved?.version && current && saved.version !== current;
  const last = other ? undefined : saved; // the record says nothing about what is online then
  lines.push('', `${t.host}: site ${t.site}, target ${folder}`);
  if (other) lines.push(`  WARNING: version ${current} is online, but the last recorded upload, of ${saved.time}, is ${saved.version}. Something else was released since, for example by an undo. Everything on this site is replaced, and it is not known what differs`);
  else if (!last) lines.push('  No earlier upload is recorded. Everything that is on this site is replaced');
  else {
    lines.push(`  Compared with the upload of ${last.time}`);
    if (!last.version || !current) lines.push(`  NOT CHECKED whether this upload is still online: ${current ? 'the record names no version' : '--online is missing'}`);
  }
  const before = last?.files ?? {};
  const names = Object.keys(files).sort();
  list('New', names.filter((n) => !before[n]));
  list('Changed', names.filter((n) => before[n] && before[n] !== files[n]));
  list('REMOVED', Object.keys(before).filter((n) => !files[n]).sort());
  lines.push(`  Unchanged: ${names.filter((n) => before[n] === files[n]).length}`);
  list('New rules', now.filter((r) => !last?.rules.includes(r)));
  list('REMOVED rules', (last?.rules ?? []).filter((r) => !now.includes(r)));
}
for (const s of Object.keys(known)) if (!targets.some((t) => t.site === s)) lines.push('', `Site ${s} no longer belongs to this website. It stays online as it is`);
writeFileSync(path.join(out, 'firebase.json'), `${JSON.stringify({ hosting }, null, 2)}\n`);
writeFileSync(path.join(out, '.firebaserc'), `${JSON.stringify({ projects: { default: settings.project }, targets: { [settings.project]: { hosting: Object.fromEntries(prepared.map((s, i) => [hosting[i].target, [s.site]])) } } }, null, 2)}\n`);
writeFileSync(path.join(out, 'prepared.json'), JSON.stringify({ project: settings.project, sites: prepared }));
console.log([`Project: ${settings.project}`, ...lines].join('\n'));
