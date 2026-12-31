// Tests the JSON Schemas of the data formats: node tools/test-schemas.mjs [directory of a website ...]
//
// 1. Every schema uses only what the small validator below understands, and every reference leads somewhere.
// 2. The tables in the descriptions and the schemas name the same fields, required fields and values.
// 3. example.com, the examples in the descriptions and the given websites fit the schemas.
// 4. Typical mistakes do not fit.
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CRITERIA, ELEMENTS, ORDERS, OVERVIEW_CRITERIA, OVERVIEW_ELEMENTS } from '../agent/skills/check-page/scripts/lib/layouts.mjs';
import { listFiles, names, readDocument, readText, tableAfter } from '../agent/skills/check-page/scripts/lib/read.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const AGENT = path.join(ROOT, 'agent');
const problems = [];
const count = {};
const bad = (text) => problems.push(text);
const done = (kind) => { count[kind] = (count[kind] ?? 0) + 1; };

// --- Validator for the part of JSON Schema 2020-12 the schemas use ---
const loaded = {};
const load = (name) => (loaded[name] ??= JSON.parse(readText(path.join(AGENT, name))));
const resolve = (ref, file) => {
  const [other, pointer = ''] = ref.split('#');
  const name = other ? path.posix.join(path.posix.dirname(file), other) : file;
  const target = pointer.split('/').slice(1).reduce((at, key) => at?.[key], load(name));
  if (target === undefined) throw new Error(`${file}: ${ref} leads to nothing`);
  return [target, name];
};
const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
const isType = (v, t) => (t === 'integer' ? Number.isInteger(v) : typeOf(v) === t);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const KNOWN = ['$schema', 'title', 'description', '$defs', '$ref', 'type', 'enum', 'const', 'pattern', 'minLength', 'minimum', 'maximum', 'exclusiveMinimum', 'items', 'minItems', 'maxItems', 'uniqueItems', 'properties', 'required',
  'additionalProperties', 'propertyNames', 'minProperties', 'dependentRequired', 'if', 'then', 'else', 'allOf', 'anyOf', 'oneOf'];

function check(v, schema, file, at = '') {
  if (schema === true) return [];
  if (schema === false) return [`${at}: not allowed here`];
  const errors = [];
  const add = (text) => errors.push(`${at || '(top level)'}: ${text}`);
  const inner = (value, s, where = at) => check(value, s, file, where);
  if (schema.$ref) errors.push(...check(v, ...resolve(schema.$ref, file), at));
  if (schema.type && ![schema.type].flat().some((t) => isType(v, t))) { add(`is not of the type ${schema.type}`); return errors; }
  if (schema.enum && !schema.enum.some((e) => same(e, v))) add(`cannot be ${JSON.stringify(v)}`);
  if (has(schema, 'const') && !same(schema.const, v)) add(`must be ${JSON.stringify(schema.const)}`);
  if (typeof v === 'string') {
    if (schema.pattern && !new RegExp(schema.pattern, 'u').test(v)) add(`"${v}" does not fit ${schema.pattern}`);
    if ([...v].length < schema.minLength) add('is empty');
  }
  if (typeof v === 'number' && (v < schema.minimum || v > schema.maximum || v <= schema.exclusiveMinimum)) add(`${v} is out of range`);
  if (Array.isArray(v)) {
    if (v.length < schema.minItems || v.length > schema.maxItems) add('has the wrong number of entries');
    if (schema.uniqueItems && new Set(v.map((x) => JSON.stringify(x))).size < v.length) add('has an entry twice');
    if (schema.items) v.forEach((x, i) => errors.push(...inner(x, schema.items, `${at}/${i}`)));
  }
  if (typeOf(v) === 'object') {
    const keys = Object.keys(v);
    for (const k of schema.required ?? []) if (!has(v, k)) add(`"${k}" is missing`);
    for (const [k, needs] of Object.entries(schema.dependentRequired ?? {})) if (has(v, k)) for (const n of needs) if (!has(v, n)) add(`"${k}" needs "${n}"`);
    if (keys.length < schema.minProperties) add('is empty');
    for (const k of keys) {
      if (schema.propertyNames) errors.push(...inner(k, schema.propertyNames, `${at}/${k} (name)`));
      const own = schema.properties && has(schema.properties, k);
      if (own) errors.push(...inner(v[k], schema.properties[k], `${at}/${k}`));
      else if (has(schema, 'additionalProperties')) errors.push(...inner(v[k], schema.additionalProperties, `${at}/${k}`));
    }
  }
  for (const s of schema.allOf ?? []) errors.push(...inner(v, s));
  const fits = (list) => list.filter((s) => !inner(v, s).length).length;
  if (schema.anyOf && !fits(schema.anyOf)) add('fits none of the possible forms');
  if (schema.oneOf && fits(schema.oneOf) !== 1) add('must fit exactly one of the possible forms');
  if (schema.if) errors.push(...inner(v, (inner(v, schema.if).length ? schema.else : schema.then) ?? true));
  return errors;
}
const errorsOf = (value, name) => check(value, load(name), name);

// --- 1. The schemas themselves ---
const schemas = listFiles(AGENT, ['node_modules']).filter((f) => f.endsWith('.schema.json'));
const walk = (schema, file, at) => {
  if (typeof schema === 'boolean') return;
  for (const key of Object.keys(schema)) if (!KNOWN.includes(key)) bad(`${file}${at}: "${key}" is not known to this test`);
  if (schema.$ref) try { resolve(schema.$ref, file); } catch (e) { bad(e.message); }
  if (schema.pattern) try { new RegExp(schema.pattern, 'u'); } catch (e) { bad(`${file}${at}: ${e.message}`); }
  for (const key of ['properties', '$defs']) for (const [k, s] of Object.entries(schema[key] ?? {})) walk(s, file, `${at}/${key}/${k}`);
  for (const key of ['items', 'additionalProperties', 'propertyNames', 'if', 'then', 'else']) if (schema[key] !== undefined) walk(schema[key], file, `${at}/${key}`);
  for (const key of ['allOf', 'anyOf', 'oneOf']) (schema[key] ?? []).forEach((s, i) => walk(s, file, `${at}/${key}/${i}`));
};
for (const f of schemas) { walk(load(f), f, ''); done('schemas'); }
if (problems.length) finish();

// --- 2. Schemas and descriptions ---
const P = 'skills/create-page/references/';
const FORMAT = 'Field | Required | Meaning';
const SETTING = 'Name | Required | Meaning';
const PROPERTY = 'Property | Required | Meaning';
const LAYOUTS = 'skills/render/references/layouts.md';
// file, header of the table, schema, path in it, column that says what is required, fields the table leaves out
const TABLES = [
  [P + 'site-settings.md', 'Field | Meaning', 'schemas/site.schema.json', '', null],
  [P + 'site-settings.md', 'Field | Meaning', 'schemas/site.schema.json', '/properties/languages/additionalProperties', null, [], 1],
  [P + 'authors.md', FORMAT, 'schemas/author.schema.json', '', 0],
  [P + 'authors.md', FORMAT, 'schemas/site.schema.json', '/properties/publisher', 0, [], 1],
  [P + 'images.md', FORMAT, 'schemas/media.schema.json', '', 0, ['custom']],
  [P + 'addresses.md', 'Field | Meaning', 'schemas/redirects.schema.json', '/items', null],
  [P + 'data-format.md', 'Field | Article | Page | Meaning', 'schemas/page.schema.json', '', null],
  ['skills/blocks/references/block-format.md', FORMAT, 'schemas/block.schema.json', '', 0],
  [P + 'embedding.md', FORMAT, 'schemas/common.schema.json', '/$defs/embeds/items', 0],
  [P + 'embedding.md', FORMAT, 'schemas/third-party.schema.json', '/additionalProperties', 0, [], 1],
  ['skills/setup/references/editors.md', FORMAT, 'schemas/editors.schema.json', '/additionalProperties', 0],
  [LAYOUTS, PROPERTY, 'schemas/layouts.schema.json', '', 0],
  [LAYOUTS, PROPERTY, 'schemas/layouts.schema.json', '/properties/layouts/additionalProperties', 0, [], 1],
  [LAYOUTS, PROPERTY, 'schemas/layouts.schema.json', '/properties/rules/items', 0, [], 2],
  [LAYOUTS, PROPERTY, 'schemas/layouts.schema.json', '/properties/overviews/items', 0, [], 3],
  ['skills/editorial/references/rulebook.md', FORMAT, 'schemas/text-types.schema.json', '/additionalProperties', 0],
  ['backend/sftp/BACKEND.md', SETTING, 'backend/sftp/schemas/settings.schema.json', '', 0],
  ['backend/gcp-simple-firebase/BACKEND.md', SETTING, 'backend/gcp-simple-firebase/schemas/settings.schema.json', '', 0],
  ['routing/htaccess/ROUTING.md', SETTING, 'routing/htaccess/schemas/settings.schema.json', '', 0],
  ['routing/manual/ROUTING.md', SETTING, 'routing/manual/schemas/settings.schema.json', '', 0],
];
// values that are not in the row of the table, but in another place
const ELSEWHERE = {
  'schemas/redirects.schema.json status': P + 'addresses.md',
  'schemas/page.schema.json changeInfo': P + 'public-changes.md',
  'schemas/block.schema.json status': P + 'data-format.md',
  'routing/manual/schemas/settings.schema.json statuses': P + 'addresses.md',
};
const doc = (name) => readText(path.join(AGENT, name)).replace(/^ +\|/gm, '|');
const nth = (text, header, n) => { for (; n > 0; n--) { const i = text.indexOf(`| ${header} |`); text = text.slice(i + header.length + 4); } return tableAfter(text, header); };
const at = (schema, pointer) => pointer.split('/').slice(1).reduce((x, k) => x[k], schema);
const valuesIn = (s) => [...(s?.enum ?? []), ...(s?.items?.enum ?? [])];
for (const [file, header, name, pointer, column, extra = [], n = 0] of TABLES) {
  const rows = new Map(nth(doc(file), header, n).flatMap(([cell, ...rest]) => names(cell).map((k) => [k, rest])));
  const schema = at(load(name), pointer);
  const where = `${file} and ${name}${pointer}`;
  for (const k of rows.keys()) if (!has(schema.properties, k)) bad(`${where}: "${k}" is only in the description`);
  for (const k of Object.keys(schema.properties)) if (!rows.has(k) && !extra.includes(k)) bad(`${where}: "${k}" is only in the schema`);
  for (const [k, cells] of rows) {
    if (column !== null && /^(yes|no)$/.test(cells[column]) && (cells[column] === 'yes') !== (schema.required ?? []).includes(k)) bad(`${where}: they differ on whether "${k}" is required`);
    const text = cells.at(-1);
    const values = valuesIn(schema.properties[k]).map(String);
    const place = ELSEWHERE[`${name} ${k}`];
    for (const v of values) if (!(place ? doc(place) : text).includes(`\`${v}\``)) bad(`${where}: the description of "${k}" does not name ${v}`);
    if (values.length && !place) for (const v of names(text)) if (/^[a-z]+$/.test(v) && !['changes', ...values, ...rows.keys()].includes(v)) bad(`${where}: the description of "${k}" names ${v}, the schema does not`);
    done('fields');
  }
}
// elements and criteria of layouts: description, schema and program
{
  const schema = load('schemas/layouts.schema.json');
  const compare = (what, header, inSchema, inProgram) => {
    const described = tableAfter(doc(LAYOUTS), header).flatMap(([cell]) => names(cell)).filter((n) => !n.startsWith('custom.')).sort().join();
    for (const [place, list] of [['the schema', inSchema], ['layouts.mjs', inProgram]]) if ([...list].sort().join() !== described) bad(`${LAYOUTS} and ${place}: the ${what} differ`);
    done('fields');
  };
  compare('elements', 'Element | What visitors see | Advice', at(schema, '/properties/layouts/additionalProperties/properties/elements/items/anyOf/0').enum, ELEMENTS);
  compare('criteria', 'Criterion | Fits if', at(schema, '/$defs/criteria/propertyNames/anyOf/0').enum, CRITERIA);
  const entry = at(schema, '/properties/overviews/items/properties');
  const rows = new Map(nth(doc(LAYOUTS), PROPERTY, 3).map(([cell, , text]) => [names(cell)[0], text]));
  for (const [k, inSchema, inProgram] of [['when', Object.keys(schema.$defs.overviewCriteria.properties), OVERVIEW_CRITERIA], ['elements', entry.elements.items.enum, OVERVIEW_ELEMENTS], ['order', entry.order.anyOf[0].enum, ORDERS]]) {
    if (inSchema.join() !== inProgram.join()) bad(`layouts.schema.json and layouts.mjs: "${k}" of overviews differs`);
    for (const v of inProgram) if (!rows.get(k).includes(`\`${v}\``)) bad(`${LAYOUTS}: "${k}" of overviews does not name ${v}`);
    done('fields');
  }
}
// pages: required and allowed depend on the type and the status
{
  const base = { id: '20261224-1', title: 'x', lastModified: '2026-12-24T15:26:00+01:00' };
  const full = { ...base, slug: 'x', abstract: 'x', authors: ['x'], version: '1', primaryCategory: 'x', seoDescription: 'x' };
  const drop = (o, k) => Object.fromEntries(Object.entries(o).filter(([key]) => key !== k));
  for (const [cell, article, page] of tableAfter(doc(P + 'data-format.md'), 'Field | Article | Page | Meaning')) for (const [type, word] of [['article', article], ['page', page]]) for (const k of names(cell)) {
    const times = { firstPublished: base.lastModified, displayPublished: base.lastModified };
    const allowed = type === 'article' ? full : { ...base, seoDescription: 'x' };
    const start = { type, status: 'published', ...allowed, ...times };
    const lacks = errorsOf(drop(start, k), 'schemas/page.schema.json').some((e) => e.includes(`"${k}" is missing`));
    if (['required', 'if published'].includes(word) !== lacks) bad(`page.schema.json: "${k}" of ${type}: the description says "${word}"`);
    if (word === 'if published' && errorsOf({ ...drop(start, k), status: 'unpublished' }, 'schemas/page.schema.json').length) bad(`page.schema.json: "${k}" must not be required for unpublished content`);
    const refusedWith = (status) => errorsOf({ ...start, status, [k]: full[k] ?? 'x' }, 'schemas/page.schema.json').some((e) => e === `/${k}: not allowed here`);
    const refused = refusedWith(word === 'while unpublished' ? 'unpublished' : 'published');
    if (word === 'while unpublished' && !refusedWith('published')) bad(`page.schema.json: "${k}" must not be allowed for published content`);
    if ((word === '–') !== refused) bad(`page.schema.json: "${k}" of ${type} ${refused ? 'is refused' : 'is allowed'}, the description says "${word}"`);
    done('rules for pages');
  }
}

// --- 3. Real files and the examples in the descriptions ---
const fit = (value, name, where) => { for (const e of errorsOf(value, name)) bad(`${where}: ${e}`); done('files and examples'); };
function website(root) {
  const json = (f) => JSON.parse(readText(path.join(root, f)));
  const label = (f) => `${path.basename(root)}/${f}`;
  for (const [f, s] of [['data/site.json', 'site'], ['data/categories.json', 'categories'], ['data/tags.json', 'tags'], ['data/redirects.json', 'redirects'], ['data/block-categories.json', 'block-categories'], ['data/third-party.json', 'third-party'], ['config/fields.json', 'fields'], ['config/layouts.json', 'layouts'], ['config/editorial/types.json', 'text-types'], ['config/editors.json', 'editors']])
    if (existsSync(path.join(root, f))) fit(json(f), `schemas/${s}.schema.json`, label(f));
  for (const f of listFiles(path.join(root, 'data')).map((x) => `data/${x}`)) {
    if (/^data\/authors\/.*\.json$/.test(f)) fit(json(f), 'schemas/author.schema.json', label(f));
    if (/^data\/media\/.*\.json$/.test(f)) fit(json(f), 'schemas/media.schema.json', label(f));
    if (/^data\/(pages|planned)\/.*\.md$/.test(f)) fit(readDocument(path.join(root, f)).meta, 'schemas/page.schema.json', label(f));
    if (/^data\/blocks\/.*\.md$/.test(f)) fit(readDocument(path.join(root, f)).meta, 'schemas/block.schema.json', label(f));
  }
  const config = json('data/site.json');
  for (const [kind, settings] of [['backend', 'backendSettings'], ['routing', 'routingSettings']]) {
    const s = `${kind}/${config[kind]}/schemas/settings.schema.json`;
    if (config[settings] && !existsSync(path.join(root, 'config', kind, config[kind])) && existsSync(path.join(AGENT, s))) fit(config[settings], s, label(settings));
  }
  if (existsSync(path.join(root, 'history'))) for (const d of readdirSync(path.join(root, 'history'))) if (existsSync(path.join(root, 'history', d, 'change.json'))) fit(json(`history/${d}/change.json`), 'store/files/schemas/change.schema.json', label(`history/${d}`));
}
for (const root of [path.join(ROOT, 'example.com'), ...process.argv.slice(2).map((x) => path.resolve(x))]) website(root);

const example = (file, start) => {
  const block = [...doc(file).matchAll(/```json\n([\s\S]*?)```/g)].map((m) => m[1].trim()).find((t) => t.startsWith(start) || t.replace(/\s+/g, ' ').startsWith(start));
  if (!block) { bad(`${file}: the example that begins with ${start} is missing`); return null; }
  return JSON.parse(/^"/.test(block) ? `{${block}}` : block);
};
const EXAMPLES = [
  [P + 'authors.md', '{ "type"', 'schemas/author.schema.json'],
  [P + 'categories-tags.md', '{ "web"', 'schemas/categories.schema.json'],
  [P + 'categories-tags.md', '{ "html"', 'schemas/tags.schema.json'],
  [P + 'addresses.md', '[ { "from"', 'schemas/redirects.schema.json'],
  ['skills/blocks/references/block-format.md', '{ "legal"', 'schemas/block-categories.schema.json'],
  ['skills/customize/references/customization.md', '{ "page"', 'schemas/fields.schema.json'],
  [LAYOUTS, '{ "default"', 'schemas/layouts.schema.json'],
  [P + 'embedding.md', '{ "www.', 'schemas/third-party.schema.json'],
  ['skills/editorial/references/rulebook.md', '{ "news"', 'schemas/text-types.schema.json'],
  ['skills/setup/references/editors.md', '{ "maria"', 'schemas/editors.schema.json'],
  ['store/files/STORE.md', '{ "time"', 'store/files/schemas/change.schema.json'],
];
for (const [file, start, name] of EXAMPLES) { const value = example(file, start); if (value) fit(value, name, file); }
fit(example(LAYOUTS, '"overviews"'), 'schemas/layouts.schema.json', `${LAYOUTS}, overviews`);
const site = JSON.parse(readText(path.join(ROOT, 'example.com/data/site.json')));
fit({ ...site, ...example(P + 'domains.md', '"domains"') }, 'schemas/site.schema.json', P + 'domains.md');
fit({ ...site, ...example(P + 'country-versions.md', '"languages"') }, 'schemas/site.schema.json', P + 'country-versions.md');
fit(example('routing/firebase/GONE.md', '"gone"'), 'routing/firebase/schemas/settings.schema.json', 'routing/firebase/GONE.md');
fit({ project: 'x', site: 'x', plan: 'spark', storage: 'x', ...example('backend/gcp-simple-firebase/BACKEND.md', '"domains"') }, 'backend/gcp-simple-firebase/schemas/settings.schema.json', 'backend/gcp-simple-firebase/BACKEND.md');
fit({ host: 'x', path: '/x', storage: 'x', ...example('backend/sftp/BACKEND.md', '"domains"') }, 'backend/sftp/schemas/settings.schema.json', 'backend/sftp/BACKEND.md');

// --- 4. Mistakes ---
const read = (f) => (f.endsWith('.md') ? readDocument(path.join(ROOT, 'example.com', f)).meta : JSON.parse(readText(path.join(ROOT, 'example.com', f))));
const ART = 'data/pages/en/articles/how-a-page-is-made.md';
const ABOUT = 'data/pages/en/about.md';
const BLOCK = 'data/blocks/en/project-box.md';
const TIME = '2026-12-24T15:26:00+01:00';
const MISTAKES = {
  page: [[ART, { type: 'news' }], [ART, { status: 'draft' }], [ART, { id: 'first' }], [ART, { version: 1 }], [ART, { lastModified: '2026-12-24' }], [ART, { slug: 'Not A Slug' }], [ART, { firstPublished: undefined }], [ART, { colour: 'red' }], [ART, { title: null }],
    [ART, { reviewedBy: ['jane-doe'], reviewedAt: undefined }], [ART, { synchronized: undefined }], [ART, { recheck: 'soon' }], [ART, { recheck: 'P' }], [ART, { recheck: undefined, recheckFrom: TIME }], [ART, { robotsIndex: 'no' }], [ART, { hashtags: ['#web'] }], [ART, { tags: 'html' }], [ART, { notShownIn: 'de-ch' }], [ART, { notShownIn: [] }], [ART, { publishAt: TIME }], [ART, { embeds: [] }], [ART, { embeds: [{ what: 'x', kinds: ['html'] }] }], [ART, { embeds: [{ what: 'x', kinds: ['iframe'], confirmed: TIME }] }], [ART, { embeds: [{ what: 'x', kinds: ['html'], hosts: ['https://a.org/'], confirmed: TIME }] }], [ART, { basedOn: TIME }], [ART, { status: 'unpublished', basedOn: TIME }], [ART, { status: 'unpublished', publishAt: 'monday' }],
    [ART, { sources: [{ title: 'x' }] }], [ART, { sources: [{ title: 'x', url: 'https://example.com', page: 3 }] }], [ART, { changes: [{ date: TIME, type: 'fix', note: 'x' }] }], [ART, { leadImageShow: ['all', 'credit'] }], [ART, { canonical: '/en/' }],
    [ABOUT, { primaryCategory: 'web' }], [ABOUT, { seoDescription: undefined }], [ABOUT, { type: 'block' }]],
  block: [[BLOCK, { slug: 'x' }], [BLOCK, { mode: 'fields', fields: undefined }], [BLOCK, { mode: 'text' }], [BLOCK, { useWhen: undefined }], [BLOCK, { changeInfo: 'list' }], [BLOCK, { show: ['credit'] }], [BLOCK, { fields: [{ name: 'Price', label: 'x', type: 'text' }] }]],
  site: [['data/site.json', { baseUrl: 'https://example.com/' }], ['data/site.json', { colour: 'red' }], ['data/site.json', { urlStyle: 'flat' }], ['data/site.json', { formatVersion: 2 }], ['data/site.json', { publisher: { name: 'x' } }], ['data/site.json', { languages: {} }],
    ['data/site.json', { languages: { EN: site.languages.en } }], ['data/site.json', { languages: { en: { ...site.languages.en, navigation: [{ label: 'x', page: 'index.md', tag: 'html' }] } } }], ['data/site.json', { languages: { ...site.languages, 'de-at': { label: 'x' } } }], ['data/site.json', { languages: { ...site.languages, 'de-at': { fallback: 'de' } } }], ['data/site.json', { authorPages: 'no' }], ['data/site.json', { overviewArchive: 'year' }], ['data/site.json', { overviewLimit: 0 }], ['data/site.json', { overviewLimit: 'none' }], ['data/site.json', { sitemapSplit: true }], ['data/site.json', { siteArchive: true }], ['data/site.json', { languages: { en: { ...site.languages.en, navigation: [{ label: 'x', archive: false }] } } }], ['data/site.json', { defaultImage: 'images/logo.png' }], ['data/site.json', { defaultImage: true }],
    ['data/site.json', { domains: [{ url: 'https://example.de/', use: 'redirect' }] }], ['data/site.json', { domains: [{ url: 'https://example.de', use: 'website' }] }], ['data/site.json', { domains: [{ url: 'https://example.de', use: 'redirect', languages: ['de'] }] }]],
  author: [['data/authors/jane-doe.json', { type: 'robot' }], ['data/authors/jane-doe.json', { summary: 'x' }], ['data/authors/jane-doe.json', { email: 'x' }], ['data/authors/jane-doe.json', { type: 'organization', jobTitle: { en: 'x' } }], ['data/authors/jane-doe.json', { profiles: [{ label: 'x' }] }]],
  media: [['data/media/pages.png.json', { alt: undefined }], ['data/media/pages.png.json', { width: '1200' }], ['data/media/pages.png.json', { height: 0 }], ['data/media/pages.png.json', { alt: 'x' }]],
};
for (const [name, list] of Object.entries(MISTAKES)) for (const [f, change] of list) {
  const value = JSON.parse(JSON.stringify({ ...read(f), ...change }));
  if (!errorsOf(value, `schemas/${name}.schema.json`).length) bad(`${name}.schema.json accepts ${JSON.stringify(change)}`);
  done('mistakes');
}
const H = 'a'.repeat(64);
for (const [name, value] of [['schemas/redirects', [{ from: 'en/a' }]], ['schemas/redirects', [{ from: 'en/a', to: 'en', status: 410 }]], ['schemas/redirects', [{ from: '/en/a/', to: 'en' }]], ['schemas/redirects', [{ from: 'en/a', to: 'en', status: 303 }]],
  ['schemas/categories', { a: { label: { en: 'A' }, slug: { en: 'a' }, children: { b: { label: { en: 'B' } } } } }], ['schemas/tags', { a: { label: { en: 'A' }, slug: { en: 'a' }, children: {} } }], ['schemas/block-categories', { a: {} }],
  ['schemas/fields', { page: { x: { type: 'text', label: { en: 'x' }, localized: true } } }], ['schemas/fields', { site: {} }], ['schemas/editors', { a: { name: 'A', email: 'x' } }],
  ['schemas/third-party', { 'a.org': { provider: 'x' } }], ['schemas/third-party', { 'https://a.org': { provider: 'x', purpose: 'x', loading: 'click', privacyPolicy: 'done', consentTool: 'done', checked: TIME } }], ['schemas/third-party', { 'a.org': { provider: 'x', purpose: 'x', loading: 'later', privacyPolicy: 'done', consentTool: 'done', checked: TIME } }],
  ['schemas/text-types', { news: { label: { en: 'News' } } }], ['schemas/text-types', { News: { label: { en: 'News' }, useWhen: 'x' } }], ['schemas/layouts', { rules: [] }], ['schemas/layouts', { layouts: {} }], ['schemas/layouts', { layouts: { a: { purpose: 'x', elements: ['title', 'price'] } } }], ['schemas/layouts', { layouts: { a: { elements: ['title', 'text'] } } }],
  ['schemas/layouts', { layouts: { a: { purpose: 'x', elements: ['title', 'text'] } }, rules: [{ layout: 'a', when: {} }] }], ['schemas/layouts', { layouts: { a: { purpose: 'x', elements: ['title', 'text'] } }, rules: [{ layout: 'a', when: { colour: 'red' } }] }],
  ...[{ when: { category: 'a' } }, { elements: ['title'] }, { when: {}, order: 'date' }, { when: { author: 'a' }, order: 'date' }, { when: { tag: 'a' }, order: 'random' }, { when: { tag: 'a' }, order: [] }, { when: { tag: 'a' }, elements: ['title', 'text'] }].map((x) => ['schemas/layouts', { overviews: [x] }]),
  ['schemas/layouts', { overviews: [] }], ['schemas/layouts', { default: 'standard', overviews: [{ when: { tag: 'a' }, order: 'title' }] }],
  ['store/files/schemas/change', { time: TIME, kind: 'edit', reason: 'x', content: [], files: {} }], ['backend/sftp/schemas/settings', { host: 'x', path: '/x', storage: 'x', password: 'x' }], ['backend/sftp/schemas/record', { host: 'x', path: '/x', files: [{ path: 'a', hash: 'x' }], directories: [] }],
  ['backend/sftp/schemas/backup', { host: 'x', path: '/x', files: [{ path: 'a', before: null, after: H, copy: 'a.html', known: null }] }], ['backend/gcp-simple-firebase/schemas/settings', { project: 'x', site: 'x', plan: 'free', storage: 'x' }],
  ['backend/gcp-simple-firebase/schemas/record', { project: 'x', sites: { x: { time: TIME, files: { a: 'x' }, rules: [] } } }], ['routing/firebase/schemas/settings', { gone: { service: 'x' } }], ['routing/manual/schemas/settings', { statuses: [404], mainAddress: true }],
  ['routing/htaccess/schemas/settings', { mainAddress: 'yes' }], ['backend/manual/schemas/settings', { errorPage: '/404.html' }]]) {
  if (!errorsOf(value, `${name}.schema.json`).length) bad(`${name}.schema.json accepts ${JSON.stringify(value)}`);
  done('mistakes');
}
finish();

function finish() {
  for (const p of problems) console.log(`- ${p}`);
  console.log(`${Object.entries(count).map(([k, n]) => `${n} ${k}`).join(', ')}: ${problems.length} problems`);
  process.exit(problems.length ? 1 : 0);
}
