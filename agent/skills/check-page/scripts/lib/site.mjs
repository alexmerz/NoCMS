// The website as the data describes it: settings, content, addresses
import { existsSync } from 'node:fs';
import path from 'node:path';
import { usesOverlay } from './embeds.mjs';
import { STANDARD, arrange, layoutOf, layoutProblems, overviewOf } from './layouts.mjs';
import { UNITS, divide, periodLabel } from './periods.mjs';
import { borrow, fillTexts, groupKey, inherit, regionProblems } from './regions.mjs';
import { listFiles, markdown, names, readDocument, readText, tableAfter } from './read.mjs';

// ahead: as if everything planned with "publishAt" were already public
export function loadSite(root, plugin, report, ahead = false) {
  const file = (...p) => path.join(root, ...p);
  const broken = [];
  const json = (name, fallback) => {
    if (!existsSync(file(name))) return fallback;
    try { return JSON.parse(readText(file(name))); } catch (error) { broken.push(`${name}: not valid JSON, ${error.message}`); return fallback; }
  };
  const settings = json('data/site.json');
  const config = settings && inherit(settings);
  if (!config) return { broken: broken.length ? broken : ['data/site.json is missing'] };
  if (!config.baseUrl || !config.languages || !config.languages[config.defaultLanguage]) return { broken: ['data/site.json: "baseUrl", "languages" or "defaultLanguage" is missing or does not fit'] };
  const texts = (name, fallback) => fillTexts(json(name, fallback), config.languages); // country versions get the texts of their default version
  const site = { settings, regionProblems: regionProblems(settings), root, plugin, file, json, config, broken, languages: Object.keys(config.languages), primary: config.defaultLanguage, rootPage: config.rootPage ?? 'primary' };
  // Every language belongs to one domain, each domain has a directory. Wrong entries are reported by the checks of the source
  const listed = (Array.isArray(config.domains) ? config.domains : []).filter((d) => /^https?:\/\/[^/]+$/.test(d?.url ?? ''));
  const others = [];
  for (const d of listed.filter((x) => x.use === 'website')) {
    const own = (Array.isArray(d.languages) ? d.languages : []).filter((l, i, all) => site.languages.includes(l) && l !== site.primary && all.indexOf(l) === i && !others.some((o) => o.languages.includes(l)));
    if (own.length) others.push({ base: d.url, directory: `www-domains/${new URL(d.url).host}`, languages: own, primary: own[0] });
  }
  const rest = site.languages.filter((l) => l !== site.primary && !others.some((o) => o.languages.includes(l)));
  site.domains = [{ base: config.baseUrl.replace(/\/$/, ''), directory: 'www-public', languages: [site.primary, ...rest], primary: site.primary }, ...others];
  site.forwarded = listed.filter((d) => d.use === 'redirect').map((d) => d.url);
  site.fields = texts('config/fields.json', {});
  site.textTypes = texts('config/editorial/types.json', null);
  site.tags = texts('data/tags.json', {});
  site.redirects = json('data/redirects.json', []);
  site.thirdParties = texts('data/third-party.json', {});
  site.overlays = usesOverlay(config, site.thirdParties);
  const hosts = new Set([...site.domains.map((d) => d.base), ...site.forwarded].map((url) => new URL(url).hostname.replace(/^www\./, '')));
  site.isOwn = (host) => hosts.has(host.replace(/^www\./, ''));
  site.blockCategories = texts('data/block-categories.json', {});
  site.categories = {};
  const walk = (tree, parents) => {
    for (const [id, category] of Object.entries(tree ?? {})) {
      if (site.categories[id]) report('category-texts', 'data/categories.json', `the id "${id}" appears more than once`);
      site.categories[id] = { ...category, id, path: [...parents, id], parent: parents.at(-1) };
      walk(category.children, [...parents, id]);
    }
  };
  walk(texts('data/categories.json', {}), []);
  site.authors = {};
  for (const name of listFiles(file('data/authors')).filter((n) => n.endsWith('.json'))) site.authors[name.slice(0, -5)] = texts(`data/authors/${name}`, {});
  site.media = {};
  for (const name of listFiles(file('data/media'))) if (name.endsWith('.json')) site.media[name.slice(0, -5)] = texts(`data/media/${name}`, {});
  site.mediaFiles = listFiles(file('data/media')).filter((n) => !n.endsWith('.json'));

  const documents = (directory) => listFiles(file(directory)).filter((n) => n.endsWith('.md')).flatMap((name) => {
    const where = `${directory}/${name}`;
    try {
      const { meta, body } = readDocument(file(where));
      return [{ ...meta, meta, body, md: markdown(body), name, where, l: name.split('/')[0], live: meta.status === 'published', article: meta.type === 'article' }];
    } catch (error) { broken.push(`${where}: ${error.message}`); return []; }
  });
  site.pages = documents('data/pages');
  site.planned = documents('data/planned');
  site.ahead = [];
  if (ahead) site.pages = site.pages.map((p) => {
    const next = site.planned.find((x) => x.name === p.name) ?? p;
    const { publishAt, basedOn, ...rest } = next.meta;
    if (Number.isNaN(Date.parse(publishAt)) || (next === p ? p.live : !p.live)) return p;
    site.ahead.push({ where: p.where, from: next.where, time: Date.parse(publishAt) });
    const meta = { ...rest, status: 'published', lastModified: publishAt, firstPublished: rest.firstPublished ?? publishAt, displayPublished: rest.displayPublished ?? publishAt };
    if (/^P/.test(meta.recheck ?? '')) meta.recheckFrom ??= meta.firstPublished;
    return { ...p, ...Object.fromEntries(Object.keys(p.meta).map((k) => [k, undefined])), ...meta, meta, body: next.body, md: next.md, live: true, article: meta.type === 'article' };
  });
  site.blocks = {};
  for (const b of documents('data/blocks')) site.blocks[b.name.slice(0, -3)] = { ...b, block: b.name.slice(b.l.length + 1, -3) };
  if (broken.length) return site;
  // The block a page in the language l shows
  site.blockOf = (l, name) => { const own = site.blocks[`${l}/${name}`]; return own?.live ? own : site.blocks[`${config.languages[l]?.fallback}/${name}`] ?? own; };
  // Pages a country version shows from its default version. They are not in site.pages, because they have no source of their own
  const { borrowed, names: otherNames } = borrow(site.pages.filter((p) => p.live && site.languages.includes(p.l)), config.languages);
  site.borrowed = borrowed;
  site.groupOf = (p) => (groupKey(p) ? site.livePages.filter((x) => groupKey(x) === groupKey(p)) : [p]);

  // --- Addresses ---
  site.isStart = (address) => site.languages.includes(address);
  const slug = (thing, l) => thing?.slug?.[l] ?? '?';
  site.categoryAddress = (l, id) => [l, ...(site.categories[id]?.path ?? ['?']).map((c) => slug(site.categories[c], l))].join('/');
  site.tagAddress = (l, id) => `${l}/${config.languages[l].tagPath}/${slug(site.tags[id], l)}`;
  site.authorAddress = (l, id) => `${l}/${config.languages[l].authorPath}/${site.authors[id]?.slug ?? '?'}`;
  site.archiveAddress = (l) => `${l}/${config.languages[l].archivePath}`;
  const flat = (address) => config.urlStyle === 'file' && !site.isStart(address);
  site.fileOf = (address) => (flat(address) ? `${address}.html` : `${address}/index.html`);
  site.domainOf = (address) => site.domains.find((d) => d.languages.includes(address.split('/')[0])) ?? site.domains[0];
  site.urlOf = (address) => { const d = site.domainOf(address); return address === d.primary && site.rootPage === 'primary' ? `${d.base}/` : flat(address) ? `${d.base}/${address}.html` : `${d.base}/${address}/`; };
  site.nameOf = (id) => [site.authors[id]?.honorificPrefix, site.authors[id]?.name].filter(Boolean).join(' ');
  for (const p of [...site.pages, ...borrowed]) {
    p.inLanguage = site.languages.includes(p.l);
    p.allCategories = p.article ? [p.primaryCategory, ...(p.categories ?? [])].filter(Boolean) : [];
    p.address = !p.inLanguage ? null : p.article ? `${site.categoryAddress(p.l, p.primaryCategory)}/${p.slug}` : p.name.slice(0, -3).replace(/\/index$/, '');
  }
  site.byName = Object.fromEntries([...site.pages, ...borrowed].map((p) => [p.name, p]));
  for (const [name, p] of Object.entries(otherNames)) if (!site.byName[name]?.live) site.byName[name] = p;
  site.livePages = [...site.pages.filter((p) => p.live && p.inLanguage), ...borrowed];
  // What a country version only shows from its default version counts there
  const counts = (x, address) => site.urlOf(!config.languages[x.l].fallback || x.items.some((p) => !p.origin) ? x.address : address(config.languages[x.l].fallback, x.id));
  site.canonicalOf = (x) => (x.of ? archiveCanonical(x) : x.items ? counts(x, { category: site.categoryAddress, tag: site.tagAddress, author: site.authorAddress, all: site.archiveAddress }[x.kind]) : x.canonical ?? site.urlOf((x.origin ?? x).address));
  // An archive page with nothing of its own country counts in the default version, if that has the same one
  const archiveCanonical = (x) => {
    const { fallback } = config.languages[x.l];
    const other = fallback && x.items.every((p) => p.origin) && site.archives.find((a) => a.l === fallback && a.of.kind === x.of.kind && a.of.id === x.of.id && a.period === x.period);
    return site.urlOf((other || x).address);
  };
  // Layouts of the user. p.own: the page does not have the normal layout, p.layout.shows: which elements it has
  const layoutFile = json('config/layouts.json', null);
  site.layouts = layoutFile?.layouts ? layoutFile : null;
  site.layoutProblems = [];
  if (broken.length) return site;
  if (layoutFile) {
    const known = (criterion, v) => ({ type: ['article', 'page'], language: site.languages, tag: Object.keys(site.tags), author: Object.keys(site.authors), category: Object.keys(site.categories), primaryCategory: Object.keys(site.categories), article: site.pages.filter((p) => p.article).flatMap((p) => [p.id, p.variantGroup]) }[criterion] ?? site.fields.page?.[criterion.slice(7)]?.values ?? [v]).includes(v);
    site.layoutProblems = layoutProblems(layoutFile, site.fields.page ?? {}, known);
  }
  for (const p of [...site.pages, ...borrowed]) {
    p.own = Boolean(p.template);
    if (!site.layouts || site.layoutProblems.length) continue;
    p.layout = layoutOf(site.layouts, { ...p, language: p.l, categories: p.allCategories }, (id) => site.categories[id]?.path ?? [id]);
    p.own = Boolean(p.layout.layout) && p.layout.layout !== STANDARD;
    p.elements = site.layouts.layouts[p.layout.layout]?.elements;
  }
  const articles = (l) => site.livePages.filter((p) => p.article && p.l === l);
  site.articles = articles;
  site.overviews = [];
  site.profiles = [];
  site.authorPages = config.authorPages !== false;
  for (const l of site.languages) {
    for (const id of Object.keys(site.categories)) { const items = articles(l).filter((p) => p.allCategories.some((c) => site.categories[c]?.path.includes(id))); if (items.length) site.overviews.push({ kind: 'category', l, id, entry: site.categories[id], items, address: site.categoryAddress(l, id) }); }
    for (const id of Object.keys(site.tags)) { const items = articles(l).filter((p) => p.tags?.includes(id)); if (items.length) site.overviews.push({ kind: 'tag', l, id, entry: site.tags[id], items, address: site.tagAddress(l, id) }); }
    if (UNITS.includes(config.siteArchive) && config.languages[l].archivePath && articles(l).length) { const t = config.languages[l].strings ?? {}; site.overviews.push({ kind: 'all', l, id: 'all', entry: { label: { [l]: t.archiveAll ?? '' }, description: { [l]: (t.archiveAllDescription ?? '').replace('{name}', config.name) } }, items: articles(l), address: site.archiveAddress(l) }); }
    for (const id of Object.keys(site.authors)) { const items = articles(l).filter((p) => p.authors?.includes(id) || p.reviewedBy?.includes(id)); if (site.authorPages && items.length) site.profiles.push({ kind: 'author', l, id, items, address: site.authorAddress(l, id) }); }
  }
  if (layoutFile?.overviews && !site.layoutProblems.length) {
    for (const o of site.overviews.filter((x) => x.kind !== 'all')) {
      o.layout = overviewOf(layoutFile, { kind: o.kind, id: o.id, language: o.l }, (id) => site.categories[id]?.path ?? [id]);
      if (o.layout.problem || o.layout.reason === 'normal') continue;
      const navigation = (config.languages[o.l].navigation ?? []).map((entry) => entry.page && site.byName[`${o.l}/${entry.page}`]?.address);
      const newest = [...o.items].sort((a, b) => Date.parse(b.displayPublished) - Date.parse(a.displayPublished) || a.title.localeCompare(b.title, o.l));
      o.items = arrange(newest, o.layout.order, navigation, o.l);
    }
  }
  // What overviews and author pages list themselves, and their archive pages. A fixed order is never cut off
  site.archives = [];
  for (const o of [...site.overviews, ...site.profiles]) {
    const newest = (list) => [...list].sort((a, b) => Date.parse(b.displayPublished) - Date.parse(a.displayPublished) || a.title.localeCompare(b.title, o.l));
    const lists = o.kind === 'author' ? [newest(o.items.filter((p) => p.authors?.includes(o.id))), newest(o.items.filter((p) => p.reviewedBy?.includes(o.id)))] : [newest(o.items)];
    const { shown, periods } = (o.layout?.order ?? 'date') === 'date' ? divide(lists, config, o.kind === 'all') : { shown: [o.items], periods: [] };
    o.shown = [...new Set(shown.flat())];
    o.archives = periods.map(({ period, lists: own }) => ({ kind: 'archive', id: `${o.kind}:${o.id}, ${period}`, l: o.l, of: o, period, items: [...new Set(own.flat())], layout: o.layout, address: `${o.address}/${period}`, label: periodLabel(period, o.l, config.languages[o.l].strings?.archiveWeek ?? '{week} {year}') }));
    site.archives.push(...o.archives);
  }
  site.addresses = new Map();
  for (const x of [...site.livePages, ...site.overviews, ...site.profiles, ...site.archives]) {
    const where = x.where ?? `${x.kind} ${x.id} (${x.l})`;
    if (site.addresses.has(x.address)) report('address-unique', where, `the address ${x.address} is also used by ${site.addresses.get(x.address)}`);
    else site.addresses.set(x.address, where);
  }

  // --- Modules ---
  site.module = (kind, name, document) => [file('config', kind, name ?? '?', document), path.join(plugin, kind, name ?? '?', document)].find((f) => name && existsSync(f));
  const values = (f) => Object.fromEntries((f ? readText(f) : '').split('\n').filter((l) => /^\| `/.test(l)).map((l) => l.split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim())).flatMap(([key, ...rest]) => names(key).map((k) => [k, rest])));
  site.backend = values(site.module('backend', config.backend, 'BACKEND.md'));
  site.routing = values(site.module('routing', config.routing, 'ROUTING.md'));
  const only = (cell) => { const n = names(cell ?? ''); return n.length === 1 ? n[0] : null; };
  site.requirement = { images: only(site.backend.images?.[0]), errorPage: /backendSettings/.test(site.backend.errorPage?.[0] ?? '') ? config.backendSettings?.errorPage ?? 'none' : only(site.backend.errorPage?.[0]), serverFiles: only(site.backend.serverFiles?.[0]), domains: only(site.backend.domains?.[0]), pages: only(site.routing.pages?.[0]), delivery: only(site.routing.delivery?.[0]) };

  // --- Fields, from the descriptions of the plugin ---
  const doc = (name) => readText(path.join(plugin, 'skills', name));
  const rows = (name, header) => tableAfter(doc(name), header).flatMap(([cell, ...rest]) => names(cell).map((n) => [n, rest]));
  site.defined = {
    page: Object.fromEntries(rows('create-page/references/data-format.md', 'Field | Article | Page | Meaning')),
    author: Object.fromEntries(rows('create-page/references/authors.md', 'Field | Required | Meaning')),
    block: Object.fromEntries(rows('blocks/references/block-format.md', 'Field | Required | Meaning')),
    media: Object.fromEntries(rows('create-page/references/images.md', 'Field | Required | Meaning')),
    embeds: Object.fromEntries(rows('create-page/references/embedding.md', 'Field | Required | Meaning')),
    thirdParty: Object.fromEntries(tableAfter(doc('create-page/references/embedding.md').split('## `data/third-party.json`')[1], 'Field | Required | Meaning').map(([cell, ...rest]) => [names(cell)[0], rest])),
    site: Object.fromEntries(rows('create-page/references/site-settings.md', 'Field | Meaning')),
    editor: Object.fromEntries(rows('setup/references/editors.md', 'Field | Required | Meaning')),
  };
  const sync = tableAfter(doc('create-page/references/variants.md'), 'Property | In the other variants').find((r) => r[1] === 'Same value' && r[0].includes('`type`'));
  site.sameValue = [...names(sync[0]).filter((n) => !n.startsWith('{')), 'lastModified'];
  return site;
}
