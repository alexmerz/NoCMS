// Generates the website: node nocms/build.mjs [--clean] [--out <directory>]
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const design = fileURLToPath(new URL('..', import.meta.url));
const root = path.join(design, '..');
const other = process.argv.indexOf('--out');
const target = other > 0 && process.argv[other + 1] ? path.resolve(process.argv[other + 1]) : path.join(root, 'www-public');
const cache = path.join(design, 'node_modules', '.cache', 'nocms');
const ASSETS = 'assets';

const fail = (text) => { console.error(text); process.exit(1); };

const needed = JSON.parse(await readFile(path.join(design, 'package.json'), 'utf8')).engines.node.replace('>=', '');
const compare = (a, b) => a.split('.').reduce((result, n, i) => result || n - b.split('.')[i], 0);
if (compare(process.versions.node, needed) < 0 || Number(process.versions.node.split('.')[0]) % 2) fail(`Node.js ${process.versions.node} does not fit. Needed is an even version from ${needed}.`);
if (!existsSync(path.join(design, 'node_modules', 'astro'))) fail('The packages are missing. Run "npm ci" in design/.');

const files = async (directory) => (existsSync(directory) ? (await readdir(directory, { recursive: true, withFileTypes: true })).filter((f) => f.isFile()).map((f) => path.relative(directory, path.join(f.parentPath, f.name)).replaceAll('\\', '/')) : []);

process.env.ASTRO_TELEMETRY_DISABLED = '1';
process.env.NODE_ENV = 'production';
const work = path.join(cache, `build-${process.pid}`);
const out = path.join(work, 'out');
let error;
try {
  const { loadSite } = await import('./site.mjs');
  const site = await loadSite(root);
  globalThis.nocms = site; // read by route.astro
  const { build } = await import('astro');
  await build({
    root: design,
    outDir: out,
    cacheDir: path.join(work, 'astro'),
    site: site.config.baseUrl,
    base: site.basePath,
    output: 'static',
    trailingSlash: 'ignore',
    compressHTML: true,
    logLevel: 'warn',
    build: { format: 'directory', assets: ASSETS, redirects: false },
    integrations: [{ name: 'nocms', hooks: { 'astro:config:setup': ({ injectRoute }) => injectRoute({ pattern: '/[...path]', entrypoint: new URL('./route.astro', import.meta.url) }) } }],
  });

  // Everything is complete before anything in www-public/ changes
  const result = new Map(); // file -> content
  const pages = new Map(site.pages.map((page) => [page.file.endsWith('index.html') ? page.file : `${page.file}/index.html`, page.file]));
  for (const name of await files(out)) result.set(pages.get(name) ?? name, await readFile(path.join(out, name)));
  const missing = [...pages.values()].filter((name) => !result.has(name));
  if (missing.length) throw new Error(`Astro did not create: ${missing.join(', ')}`);
  for (const [name, content] of site.files) {
    if (result.has(name)) throw new Error(`design/public/${name} is created by the website itself. Remove it there.`);
    result.set(name, Buffer.from(content));
  }
  for (const [name, source] of site.images.files) result.set(`media/${name}`, await readFile(source));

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

  console.log(`${site.pages.length} pages, ${result.size} files, ${written} new or changed, ${remove.length} removed`);
  const kept = unknown.filter((name) => !remove.includes(name));
  if (kept.length) console.log(`Not created by this program, still in ${path.basename(target)}/:\n${kept.map((name) => `- ${name}`).join('\n')}`);
} catch (e) {
  error = e;
}
await rm(work, { recursive: true, force: true });
if (error) fail(/^The website was not generated/.test(error.message) ? error.message : error.stack);
