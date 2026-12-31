// Generates the website: node nocms/build.mjs [--clean] [--out <directory>]
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const design = fileURLToPath(new URL('..', import.meta.url));
const root = path.join(design, '..');
const other = process.argv.indexOf('--out');
const target = other > 0 && process.argv[other + 1] ? path.resolve(process.argv[other + 1]) : path.join(root, 'www-public');
const others = target === path.join(root, 'www-public') ? path.join(root, 'www-domains') : `${target}-domains`; // domains besides baseUrl
const cache = path.join(design, 'node_modules', '.cache', 'nocms');
const ASSETS = 'assets';
const MARK = 'Made with Text-Centipede NoCMS'; // a comment in every generated file, see README.md of the render modules

const fail = (text) => { console.error(text); process.exit(1); };

const needed = JSON.parse(await readFile(path.join(design, 'package.json'), 'utf8')).engines.node.replace('>=', '');
const compare = (a, b) => a.split('.').reduce((result, n, i) => result || n - b.split('.')[i], 0);
if (compare(process.versions.node, needed) < 0 || Number(process.versions.node.split('.')[0]) % 2) fail(`Node.js ${process.versions.node} does not fit. Needed is an even version from ${needed}.`);
if (!existsSync(path.join(design, 'node_modules', 'astro'))) fail('The packages are missing. Run "npm ci" in design/.');

const files = async (directory) => (existsSync(directory) ? (await readdir(directory, { recursive: true, withFileTypes: true })).filter((f) => f.isFile()).map((f) => path.relative(directory, path.join(f.parentPath, f.name)).replaceAll('\\', '/')) : []);

process.env.ASTRO_TELEMETRY_DISABLED = '1';
process.env.NODE_ENV = 'production';
const work = path.join(cache, `build-${process.pid}`);
let error;
try {
  const { loadSite } = await import('./site.mjs');
  const site = await loadSite(root);
  const { build } = await import('astro');

  // One directory per domain, each complete on its own
  const outputs = [];
  for (const domain of site.domains) outputs.push({ directory: domain.host ? path.join(others, domain.host) : target, result: await generate(domain, site, build) });

  // Everything is complete before anything in the output changes
  for (const { directory, result } of outputs) await update(directory, result);
  const hosts = site.domains.map((d) => d.host);
  const old = existsSync(others) ? (await readdir(others)).filter((name) => !hosts.includes(name)) : [];
  if (old.length) console.log(`No longer a domain with its own pages, still in ${path.basename(others)}/:\n${old.map((name) => `- ${name}`).join('\n')}`);
} catch (e) {
  error = e;
}
await rm(work, { recursive: true, force: true });
if (error) fail(/^The website was not generated/.test(error.message) ? error.message : error.stack);

async function generate(domain, site, build) {
  const own = site.pages.filter((page) => page.domain === domain);
  const out = path.join(work, `out${site.domains.indexOf(domain)}`);
  globalThis.nocms = { ...site, pages: own }; // read by route.astro
  await build({
    root: design,
    outDir: out,
    cacheDir: path.join(work, 'astro'),
    site: domain.base,
    base: domain.basePath,
    output: 'static',
    trailingSlash: 'ignore',
    compressHTML: true,
    logLevel: 'warn',
    build: { format: 'directory', assets: ASSETS, redirects: false },
    integrations: [{ name: 'nocms', hooks: { 'astro:config:setup': ({ injectRoute }) => injectRoute({ pattern: '/[...path]', entrypoint: new URL('./route.astro', import.meta.url) }) } }],
  });

  const result = new Map(); // file -> content
  const pages = new Map(own.map((page) => [page.file.endsWith('index.html') ? page.file : `${page.file}/index.html`, page]));
  for (const name of await files(out)) {
    const page = pages.get(name);
    result.set(page?.file ?? name, page ? marked(withOverview(await readFile(path.join(out, name), 'utf8'), page)) : await readFile(path.join(out, name)));
  }
  const missing = [...pages.values()].map((page) => page.file).filter((name) => !result.has(name));
  if (missing.length) throw new Error(`Astro did not create: ${missing.join(', ')}`);
  for (const [name, content] of domain.files) {
    if (result.has(name)) throw new Error(`design/public/${name} is created by the website itself. Remove it there.`);
    result.set(name, Buffer.from(content));
  }
  for (const [name, source] of site.images.of(domain.images)) result.set(`media/${name}`, await readFile(source));
  return result;
}

// Pages with an overlay get the script for it and the list of what is turned on, at the end of the content
function withOverview(html, page) {
  if (!page.embedOverview || !(page.showsEmbeds || /<div class="embed" data-embed=/.test(html))) return html;
  const at = ['</main>', '</body>'].map((end) => html.lastIndexOf(end)).find((i) => i >= 0) ?? html.length;
  return `${html.slice(0, at)}${page.embedOverview}${html.slice(at)}`;
}

// After the doctype, which has to stay first. The templates of the user need not contain it
function marked(html) {
  const doctype = /^\s*<!doctype[^>]*>/i.exec(html)?.[0] ?? '';
  return Buffer.from(`${doctype}<!-- ${MARK} -->${html.slice(doctype.length)}`);
}

async function update(target, result) {
  const before = await files(target);
  let written = 0;
  for (const [name, content] of result) {
    const file = path.join(target, name);
    if (existsSync(file) && content.equals(await readFile(file))) continue;
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, content);
    written++;
  }
  const left = before.filter((name) => !result.has(name));
  const hidden = (name) => name.split('/').some((part) => part.startsWith('.')); // for the server, such as .htaccess
  const own = left.filter((name) => name.startsWith(`${ASSETS}/`) && /\.[\w-]{8}\.\w+$/.test(name)); // earlier CSS and JavaScript
  const unknown = left.filter((name) => !own.includes(name));
  const remove = [...own, ...(process.argv.includes('--clean') ? unknown.filter((name) => !hidden(name)) : [])];
  for (const name of remove) await rm(path.join(target, name));

  const where = path.relative(root, target).replaceAll('\\', '/');
  console.log(`${where}: ${result.size} files, ${[...result.keys()].filter((name) => name.endsWith('.html')).length} of them pages, ${written} new or changed, ${remove.length} removed`);
  const kept = unknown.filter((name) => !remove.includes(name));
  if (kept.length) console.log(`Not created by this program, still in ${where}/:\n${kept.map((name) => `- ${name}`).join('\n')}`);
}
