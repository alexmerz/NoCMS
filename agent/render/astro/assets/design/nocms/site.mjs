// Reads the website and builds everything the components in src/ show
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { parse } from 'yaml';
import { overlay, overviewOfEmbeds, usesOverlay } from './embeds.mjs';
import { Images } from './images.mjs';
import { STANDARD, arrange, layoutOf, layoutProblems, overviewOf } from './layouts.mjs';
import { esc, render } from './markdown.mjs';
import { UNITS, archiveProblems, divide, periodLabel, periodOf, textsNeeded } from './periods.mjs';
import { borrow, fillTexts, generalCode, groupKey, inherit, regionProblems } from './regions.mjs';

const DETAILS = ['title', 'description', 'credit'];
const TYPES = { person: 'Person', organization: 'Organization' };
const clean = (object) => Object.fromEntries(Object.entries(object).filter(([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length)));
const newest = (a, b) => new Date(b) - new Date(a);
const hostOf = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };

export async function loadSite(root) {
  const problems = [];
  const problem = (text) => { if (!problems.includes(text)) problems.push(text); };
  const stop = () => { if (problems.length) throw new Error(`The website was not generated:\n${problems.map((p) => `- ${p}`).join('\n')}`); };
  const file = (...parts) => path.join(root, ...parts);
  const json = async (name, fallback) => {
    if (!existsSync(file(name))) { if (fallback === undefined) throw new Error(`${name} is missing`); return fallback; }
    try { return JSON.parse((await readFile(file(name), 'utf8')).replace(/^\uFEFF/, '')); } catch (error) { throw new Error(`${name} is not valid JSON: ${error.message}`); }
  };
  const list = async (directory, end) => (existsSync(file(directory)) ? (await readdir(file(directory), { recursive: true })).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith(end)).sort() : []);
  const document = async (name) => {
    const text = (await readFile(file(name), 'utf8')).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
    const match = /^---\n([\s\S]*?\n)---(?:\n([\s\S]*))?$/.exec(text);
    if (!match) throw new Error(`${name}: the metadata between the lines --- is missing`);
    try { return { ...parse(match[1]), body: match[2] ?? '', source: name }; } catch (error) { throw new Error(`${name}: ${error.message}`); }
  };

  // --- Data ---------------------------------------------------------------------------------------

  const settingsFile = await json('data/site.json');
  for (const text of regionProblems(settingsFile)) problem(`data/site.json: ${text}`);
  const config = inherit(settingsFile);
  const texts = async (name, fallback) => fillTexts(await json(name, fallback), config.languages); // country versions get the texts of their default version
  const required = { name: config.name, baseUrl: config.baseUrl, timeZone: config.timeZone, defaultLanguage: config.defaultLanguage, urlStyle: config.urlStyle, languages: config.languages, 'publisher with "type" and "name"': TYPES[config.publisher?.type] && config.publisher.name };
  for (const [key, value] of Object.entries(required)) if (!value) problem(`data/site.json: ${key} is missing or not valid`);
  for (const [l, language] of Object.entries(config.languages ?? {})) for (const key of ['label', 'tagPath', 'authorPath']) if (!language[key]) problem(`data/site.json: "${key}" of ${l} is missing`);
  stop();
  const settings = { errorPage: null, forwardingPages: true, feedLength: 20, images: {}, imageSizes: {}, ...(await json('design/nocms.json', {})) };
  const fieldTypes = await texts('config/fields.json', {});
  const languages = Object.keys(config.languages);
  const primary = config.defaultLanguage;
  const rootPage = config.rootPage ?? 'primary';
  const asDirectory = config.urlStyle !== 'file';
  const authorPages = config.authorPages !== false;
  if (!languages.includes(primary)) problem(`data/site.json: defaultLanguage "${primary}" is not one of the languages`);
  for (const text of archiveProblems(config)) problem(`data/site.json: ${text}`);
  if (!['primary', 'copy', 'redirect'].includes(rootPage)) problem(`data/site.json: rootPage "${rootPage}" is not known`);

  // Every language belongs to one domain. Each has its own directory, its own primary language and everything a website needs
  const domainFor = (url, host, own) => { const base = url.replace(/\/$/, ''); return { base, basePath: `${new URL(base).pathname.replace(/\/$/, '')}/`, host, languages: own, primary: own[0], images: new Set(), files: new Map() }; };
  const others = (config.domains ?? []).filter((d) => d.use === 'website');
  for (const d of config.domains ?? []) {
    if (!/^https?:\/\/[^/]+$/.test(d.url ?? '')) problem(`data/site.json: the "url" of a domain must be a full address without a path: ${d.url}`);
    if (!['redirect', 'website'].includes(d.use)) problem(`data/site.json: "use" of ${d.url} must be "redirect" or "website"`);
    if (d.use === 'website' && !d.languages?.length) problem(`data/site.json: "languages" of ${d.url} is missing`);
    for (const l of d.use === 'website' ? d.languages ?? [] : []) {
      if (!languages.includes(l)) problem(`data/site.json: "${l}" of ${d.url} is not one of the languages`);
      if (l === primary) problem(`data/site.json: the primary language ${l} belongs to baseUrl, not to ${d.url}`);
      if (others.some((o) => o !== d && o.languages?.includes(l))) problem(`data/site.json: the language ${l} is at several domains`);
    }
  }
  stop();
  const elsewhere = others.flatMap((d) => d.languages);
  const domains = [domainFor(config.baseUrl, null, [primary, ...languages.filter((l) => l !== primary && !elsewhere.includes(l))]), ...others.map((d) => domainFor(d.url, new URL(d.url).host, d.languages))];
  const domainOf = (l) => domains.find((d) => d.languages.includes(l)) ?? domains[0];
  const ownHosts = new Set([config.baseUrl, ...(config.domains ?? []).map((d) => d.url)].map(hostOf));
  const parties = await texts('data/third-party.json', {});
  const overlays = usesOverlay(config, parties);
  const script = await readFile(new URL('./embeds.js', import.meta.url), 'utf8');
  const expected = textsNeeded(Object.keys(JSON.parse(await readFile(new URL('./strings.json', import.meta.url), 'utf8'))), config, overlays);
  for (const l of languages) {
    const missing = expected.filter((key) => typeof config.languages[l].strings?.[key] !== 'string');
    if (missing.length) problem(`data/site.json: texts missing in "strings" of ${l}: ${missing.join(', ')}`);
  }
  stop();

  const tags = await texts('data/tags.json', {});
  const categories = {};
  const walk = (tree, parents) => {
    for (const [id, category] of Object.entries(tree)) {
      categories[id] = { ...category, id, path: [...parents, id] };
      walk(category.children ?? {}, [...parents, id]);
    }
  };
  walk(await texts('data/categories.json', {}), []);
  const authors = {};
  for (const name of await list('data/authors', '.json')) authors[name.slice(0, -5)] = await texts(`data/authors/${name}`);
  const blocks = {};
  for (const name of await list('data/blocks', '.md')) blocks[name.slice(0, -3)] = await document(`data/blocks/${name}`);
  const images = new Images(file('data/media'), file('design/node_modules/.cache/nocms'), settings.images ?? {});

  // --- Addresses ----------------------------------------------------------------------------------

  const slugOf = (thing, l, what) => { if (!thing?.slug?.[l]) { problem(`${what}: no slug in the language ${l}`); return 'missing'; } return thing.slug[l]; };
  const categoryAddress = (l, id) => [l, ...categories[id].path.map((c) => slugOf(categories[c], l, `data/categories.json, ${c}`))].join('/');
  const tagAddress = (l, id) => `${l}/${config.languages[l].tagPath}/${slugOf(tags[id], l, `data/tags.json, ${id}`)}`;
  const authorAddress = (l, id) => `${l}/${config.languages[l].authorPath}/${authors[id].slug}`;
  const archiveAddress = (l) => `${l}/${config.languages[l].archivePath}`;
  const isStart = (address) => languages.includes(address);
  const fileOf = (address) => (asDirectory || isStart(address) ? `${address}/index.html` : `${address}.html`);
  const domainAt = (address) => domainOf(address.split('/')[0]);
  const pathOf = (address) => (address === domainAt(address).primary && rootPage === 'primary' ? '' : asDirectory || isStart(address) ? `${address}/` : `${address}.html`);
  const urlOf = (address) => `${domainAt(address).base}/${pathOf(address)}`;
  // "from" is a file in the output, or null for a page delivered at any address
  const relative = (from, target, domain) => {
    if (from === null) return domain.basePath + target;
    const up = path.posix.dirname(from);
    const slash = target === '' || target.endsWith('/');
    const result = path.posix.relative(up === '.' ? '' : up, target);
    return slash ? (result ? `${result}/` : './') : result;
  };
  const linkTo = (page, address) => (domainAt(address) === page.domain ? relative(page.from, pathOf(address), page.domain) : urlOf(address));

  // --- Texts --------------------------------------------------------------------------------------

  const strings = (l) => config.languages[l].strings;
  const fill = (text, values) => esc(text).replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all);
  const visibleDate = (l, value, withTime) => {
    const date = new Date(/^\d{4}-\d\d-\d\d$/.test(value) ? `${value}T00:00:00Z` : value);
    if (Number.isNaN(date.getTime())) { problem(`Not a valid date: ${value}`); return ''; }
    const timeZone = value.length === 10 ? 'UTC' : config.timeZone;
    const day = new Intl.DateTimeFormat(l, { dateStyle: 'long', timeZone }).format(date);
    if (!withTime) return day;
    const time = new Intl.DateTimeFormat(l, { hour: 'numeric', minute: '2-digit', timeZone }).format(date).replace(/[\u202f\u00a0]/g, ' ').replace(/^0(\d)/, '$1');
    return strings(l).dateTime.replace('{date}', day).replace('{time}', time);
  };
  const time = (l, value, withTime = config.showTime === true) => `<time datetime="${esc(value)}">${esc(visibleDate(l, String(value), withTime))}</time>`;
  const external = (href, rel = '') => {
    const isExternal = /^https?:\/\//i.test(href) && !ownHosts.has(hostOf(href));
    const newTab = isExternal && config.externalLinksNewTab !== false;
    return clean({ href, target: newTab ? '_blank' : undefined, rel: [...rel.split(' '), newTab ? 'noopener' : ''].filter(Boolean).join(' ') });
  };
  const anchor = (link, text) => `<a href="${esc(link.href)}"${link.target ? ` target="${link.target}"` : ''}${link.rel ? ` rel="${esc(link.rel)}"` : ''}>${esc(text)}</a>`;
  const nameOf = (id) => [authors[id].honorificPrefix, authors[id].name].filter(Boolean).join(' ');

  const customOf = (group, values, l, where) => {
    const known = fieldTypes[group] ?? {};
    const result = {};
    for (const [name, raw] of Object.entries(values ?? {})) {
      const field = known[name];
      if (!field) { problem(`${where}: the field custom.${name} is not defined in config/fields.json`); continue; }
      const value = field.localized && raw && typeof raw === 'object' ? raw[l] : raw;
      if (value === undefined || value === null || value === '') continue;
      const html = field.type === 'date' ? time(l, value, false) : field.type === 'datetime' ? time(l, value, true)
        : field.type === 'url' ? anchor(external(value), value) : field.type === 'boolean' ? '' : esc(Array.isArray(value) ? value.join(', ') : value);
      if (field.type === 'boolean' && value !== true) continue;
      result[name] = { name, label: field.label?.[l] ?? name, type: field.type, value, html };
    }
    return result;
  };

  // --- Images -------------------------------------------------------------------------------------

  const mediaData = {};
  for (const name of await list('data/media', '.json')) {
    mediaData[name.slice(0, -5)] = await texts(`data/media/${name}`);
  }
  const sizes = {};
  for (const [name, meta] of Object.entries(mediaData)) {
    if (!existsSync(file('data/media', name))) problem(`data/media/${name}.json: the image is missing`);
    else if (!meta.width || !meta.height) problem(`data/media/${name}.json: width or height is missing`);
  }
  const used = new Set(); // sizes are only created for images in use
  const later = []; // filled in when the sizes are known

  // place: 'content' and 'portrait' get several sizes and loading, 'template' does not
  const imageFor = (page, name, show, place) => {
    const { l, from } = page;
    const meta = mediaData[name];
    if (!meta) { problem(`${page.where}: there is no image ${name} with metadata in data/media/`); return null; }
    if (typeof meta.alt?.[l] !== 'string') problem(`data/media/${name}.json: "alt" in the language ${l} is missing`);
    used.add(name);
    const { domain } = page;
    domain.images.add(name);
    const wanted = show ?? (place === 'content' ? config.imageInfo ?? ['description', 'credit'] : []);
    const visible = wanted === 'all' ? DETAILS : wanted === 'none' ? [] : typeof wanted === 'string' ? wanted.split(',').map((s) => s.trim()) : wanted.includes?.('all') ? DETAILS : wanted;
    const texts = { title: meta.title?.[l], description: meta.description?.[l], credit: meta.credit && strings(l).imageCredit.replace('{credit}', meta.credit) };
    const image = {
      name, alt: meta.alt?.[l] ?? '', loading: undefined,
      details: DETAILS.filter((k) => texts[k] && (visible.includes(k) || meta.alt?.[l])).map((kind) => ({ kind, text: texts[kind], hidden: !visible.includes(kind) })),
      custom: customOf('media', meta.custom, l, `data/media/${name}.json`),
    };
    if (place !== 'template') { if (page.images++) image.loading = 'lazy'; }
    later.push(() => {
      const size = sizes[name];
      const address = (v) => (v.url ? (v.url.startsWith('/') ? relative(from, v.url.slice(1), domain) : v.url) : relative(from, `media/${v.file}`, domain));
      Object.assign(image, { src: address(size), width: size.width, height: size.height });
      image.url = size.url ? (size.url.startsWith('/') ? domain.base + size.url : size.url) : `${domain.base}/media/${size.file}`;
      if (place !== 'template' && size.versions.length) {
        image.srcset = size.versions.map((v) => `${address(v)} ${v.width}w`).join(', ');
        image.sizes = place === 'portrait' ? settings.imageSizes.portrait ?? '5rem' : settings.imageSizes.content ?? '100vw';
      }
    });
    return image;
  };
  const figure = (holder) => `<figure><img src="${esc(holder.src)}"${holder.srcset ? ` srcset="${esc(holder.srcset)}" sizes="${esc(holder.sizes)}"` : ''} alt="${esc(holder.alt)}" width="${holder.width}" height="${holder.height}"${holder.loading ? ` loading="${holder.loading}"` : ''}>`
    + `${holder.details.length ? `<figcaption>${holder.details.map((d) => `<span class="image-${d.kind}${d.hidden ? ' visually-hidden' : ''}">${esc(d.text)}</span>`).join(' ')}</figcaption>` : ''}</figure>`;

  // --- Sources ------------------------------------------------------------------------------------

  const sources = [];
  for (const name of await list('data/pages', '.md')) {
    const source = await document(`data/pages/${name}`);
    const l = name.split('/')[0];
    if (!languages.includes(l)) { problem(`data/pages/${name}: "${l}" is not a language of this website`); continue; }
    if (source.status !== 'published') { sources.push({ ...source, name, l, draft: true }); continue; }
    const where = source.source;
    const article = source.type === 'article';
    for (const key of ['title', ...(article ? ['abstract', 'authors', 'slug', 'primaryCategory', 'displayPublished'] : [])]) if (!source[key]) problem(`${where}: "${key}" is missing`);
    source.categories = article ? [source.primaryCategory, ...(source.categories ?? [])] : [];
    for (const id of source.categories) if (id && !categories[id]) problem(`${where}: there is no category "${id}"`);
    for (const id of source.tags ?? []) if (!tags[id]) problem(`${where}: there is no tag "${id}"`);
    for (const id of [...(source.authors ?? []), ...(source.reviewedBy ?? [])]) if (!authors[id]) problem(`${where}: there is no author "${id}"`);
    sources.push({ ...source, name, l, article });
  }
  stop();
  const pages = sources.filter((s) => !s.draft);
  // Country versions show the pages of their default version, unless they have their own
  const { borrowed, names } = borrow(pages, config.languages);
  pages.push(...borrowed);
  for (const s of pages) s.address = s.article ? `${categoryAddress(s.l, s.primaryCategory)}/${s.slug}` : s.name.slice(0, -3).replace(/\/index$/, '');
  const byName = Object.fromEntries([...sources, ...borrowed].map((s) => [s.name, s]));
  for (const [name, s] of Object.entries(names)) if (!byName[name] || byName[name].draft) byName[name] = s;
  // The page a link in a text means. Texts of the default version lead to the pages of the country version that shows them
  const pageFor = (l, name) => { const at = name.split('/')[0]; return (at === config.languages[l].fallback && byName[l + name.slice(at.length)]) || byName[name]; };

  // Layouts. Without config/layouts.json, "template" of a page names a template directly
  const layoutFile = await json('config/layouts.json', null);
  const layouts = layoutFile?.layouts ? layoutFile : null;
  if (layoutFile) {
    const known = (criterion, v) => ({ type: ['article', 'page'], language: languages, tag: Object.keys(tags), author: Object.keys(authors), category: Object.keys(categories), primaryCategory: Object.keys(categories), article: sources.filter((s) => s.article).flatMap((s) => [s.id, s.variantGroup]) }[criterion] ?? fieldTypes.page?.[criterion.slice(7)]?.values ?? [v]).includes(v);
    for (const text of layoutProblems(layoutFile, fieldTypes.page ?? {}, known)) problem(`config/layouts.json: ${text}`);
    stop();
  }
  for (const s of pages) {
    if (layouts) {
      const { layout, problem: unclear } = layoutOf(layouts, { ...s, language: s.l }, (id) => categories[id].path);
      if (unclear) { problem(`${s.source}: it is not clear which layout this page gets, ${unclear}`); continue; }
      s.template = layout === STANDARD ? undefined : layout;
      s.elements = layouts.layouts[layout]?.elements;
    }
    if (s.template && !existsSync(file('design/src/templates', `${s.template}.astro`))) problem(`${s.source}: there is no template "${s.template}" in design/src/templates/`);
  }
  const articles = (l) => pages.filter((s) => s.article && s.l === l);
  const sorted = (items) => [...items].sort((a, b) => newest(a.displayPublished, b.displayPublished) || a.title.localeCompare(b.title, a.l));
  for (const l of languages) if (!byName[`${l}/index.md`] || byName[`${l}/index.md`].draft) problem(`data/pages/${l}/index.md: the start page is missing or not published`);

  const overviews = [];
  const profiles = [];
  for (const l of languages) {
    for (const id of Object.keys(categories)) {
      const items = articles(l).filter((s) => s.categories.some((c) => categories[c].path.includes(id)));
      if (items.length) overviews.push({ l, kind: 'category', id, entry: categories[id], items, address: categoryAddress(l, id) });
    }
    for (const id of Object.keys(tags)) {
      const items = articles(l).filter((s) => s.tags?.includes(id));
      if (items.length) overviews.push({ l, kind: 'tag', id, entry: tags[id], items, address: tagAddress(l, id) });
    }
    // the archive of the whole website
    if (UNITS.includes(config.siteArchive) && articles(l).length) overviews.push({ l, kind: 'all', id: 'all', entry: { label: { [l]: config.languages[l].strings.archiveAll }, description: { [l]: config.languages[l].strings.archiveAllDescription.replace('{name}', config.name) } }, items: articles(l), address: archiveAddress(l) });
    for (const id of Object.keys(authors)) {
      const wrote = articles(l).filter((s) => s.authors.includes(id));
      const reviewed = articles(l).filter((s) => s.reviewedBy?.includes(id));
      if (authorPages && (wrote.length || reviewed.length)) profiles.push({ l, id, wrote, reviewed, items: [...wrote, ...reviewed], address: authorAddress(l, id) });
    }
  }
  // What overviews and author pages list themselves, and their archive pages. A fixed order is never cut off
  const archives = [];
  for (const o of [...overviews, ...profiles]) {
    o.own = o.kind && o.kind !== 'all' ? overviewOf(layoutFile, { kind: o.kind, id: o.id, language: o.l }, (c) => categories[c].path) : { order: 'date' };
    const lists = (o.wrote ? [o.wrote, o.reviewed] : [o.items]).map(sorted);
    const { shown, periods } = o.own.order === 'date' ? divide(lists, config, o.kind === 'all') : { shown: lists, periods: [] };
    o.shown = shown;
    o.archives = periods.map(({ period, lists: own }) => ({ l: o.l, of: o, period, lists: own, items: own.flat(), address: `${o.address}/${period}`, label: periodLabel(period, o.l, config.languages[o.l].strings.archiveWeek) }));
    archives.push(...o.archives);
  }
  if (archives.length && !existsSync(file('design/src/templates/archive.astro'))) problem('design/src/templates/archive.astro is missing. It is the template for archive pages, a copy is in the plugin');
  const titles = new Map(); // every address in use
  for (const s of pages) register(s.address, s.title, s.source);
  for (const o of overviews) register(o.address, o.entry.label?.[o.l], `${o.kind} ${o.id}`);
  for (const p of profiles) register(p.address, nameOf(p.id), `author ${p.id}`);
  for (const a of archives) register(a.address, a.label, `archive page of ${a.of.kind ?? 'author'} ${a.of.id}`);
  function register(address, title, where) {
    if (titles.has(address)) problem(`The address ${address} is used twice: ${titles.get(address).where} and ${where}`);
    titles.set(address, { title, where });
  }
  stop();

  // --- Parts of pages -----------------------------------------------------------------------------

  const linkFrom = (page, source) => (href, rel) => {
    const [target, hash = ''] = href.split(/(?=#)/);
    if (!target) return clean({ href, rel });
    const to = (address, what) => {
      if (!titles.has(address)) problem(`${source}: the link to ${what} leads to nothing that is published`);
      return clean({ href: linkTo(page, address) + hash, rel });
    };
    const special = /^(category|tag|author|archive):(.+)$/.exec(target);
    if (special) {
      const [, kind, id] = special;
      if (target === 'archive:all') return to(archiveAddress(page.l), target);
      if (!{ category: categories, tag: tags, author: authors }[kind]?.[id]) { problem(`${source}: there is no ${kind} "${id}"`); return { href }; }
      return to({ category: categoryAddress, tag: tagAddress, author: authorAddress }[kind](page.l, id), target);
    }
    if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(target) || target.startsWith('/')) return external(href, rel);
    const absolute = path.posix.normalize(path.posix.join(path.posix.dirname(source), decodeURI(target)));
    if (absolute.endsWith('.md')) {
      const name = absolute.replace(/^data\/pages\//, '');
      const own = source.split('/')[2] === page.l; // a text of this version means exactly the page it names
      return to((own ? byName[name] : pageFor(page.l, name))?.address, target);
    }
    if (absolute.startsWith('data/media/') && existsSync(file(absolute))) {
      images.copy(absolute.slice(11));
      page.domain.images.add(absolute.slice(11));
      return clean({ href: relative(page.from, `media/${absolute.slice(11)}`, page.domain), rel });
    }
    problem(`${source}: the link ${href} leads to nothing`);
    return { href };
  };
  const people = (page, ids) => ids.map((id) => (titles.has(authorAddress(page.l, id)) ? anchor({ href: linkTo(page, authorAddress(page.l, id)) }, nameOf(id)) : esc(nameOf(id)))).join(', ');
  const bylineOf = (page, source) => fill(strings(page.l).byline, { authors: people(page, source.authors), date: time(page.l, source.displayPublished) });
  const reviewOf = (page, source) => source.reviewedBy && fill(strings(page.l).review, { reviewers: people(page, source.reviewedBy), date: time(page.l, source.reviewedAt) });
  const changesOf = (page, source, info) => {
    const changes = source.changes ?? [];
    if (!changes.length || info === 'none') return {};
    const t = strings(page.l);
    let updated = fill(changes[0].type === 'correction' ? t.corrected : t.updated, { date: time(page.l, changes[0].date) });
    const count = fill(t.changeCount, { count: String(changes.length) });
    if (info === 'count') updated += ` · ${count}`;
    if (info === 'list') updated += ` · <a href="#changes">${count}</a>`;
    return {
      updated,
      changes: info === 'list' ? changes.map((c) => ({
        date: time(page.l, c.date), version: c.version && t.changeVersion.replace('{version}', c.version), correction: c.type === 'correction' ? t.correction : undefined, note: c.note,
      })) : undefined,
    };
  };

  // A piece of HTML that loads something from others gets an overlay, see embeds.mjs
  const embedOf = (page, html, image) => overlay(html, { config, parties, strings: strings(page.l), language: page.l, isOwn: (host) => ownHosts.has(host.replace(/^www\./, '')), anchor: (href, text) => anchor(external(href), text), image });
  const contentOf = (page, body, source, cited, fields, stack = []) => { try { return render(body, {
    link: linkFrom(page, source),
    image: (href, show) => {
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(source), decodeURI(href)));
      if (!target.startsWith('data/media/')) problem(`${source}: images must be in data/media/: ${href}`);
      return imageFor(page, target.replace(/^data\/media\//, ''), show, 'content');
    },
    figure: (image) => { const key = `<!--nocms-image-${page.nested.push(image) - 1}-->`; return key; },
    embed: (html) => embedOf(page, html, (name) => {
      const image = imageFor(page, name, undefined, 'content');
      return image && `<!--nocms-image-${page.nested.push(image) - 1}-->`;
    }),
    block: (reference) => blockOf(page, reference, source, cited, stack),
  }, fields); } catch (error) { problem(`${source}: ${error.message}`); return []; } };

  const blockOf = (page, { name, values, content }, source, cited, stack) => {
    const own = blocks[`${page.l}/${name}`];
    const block = own?.status === 'published' ? own : blocks[`${config.languages[page.l].fallback}/${name}`] ?? own;
    const empty = { type: 'block', name, title: name, parts: [], custom: {} };
    if (!block || block.status !== 'published') { problem(`${source}: the block "${name}" does not exist in the language ${page.l} or is not published`); return empty; }
    if (stack.includes(name)) { problem(`${block.source}: the block contains itself`); return empty; }
    if ((block.mode === 'generated') !== (content !== null)) { problem(`${source}: the block "${name}" ${content === null ? 'needs content and {{/block}}' : 'must not have content'}`); return empty; }
    const fields = {};
    for (const field of block.fields ?? []) {
      const value = values[field.name];
      if (value === undefined && field.required) problem(`${source}: the block "${name}" needs a value for "${field.name}"`);
      const isDate = field.type === 'date' || field.type === 'datetime';
      fields[field.name] = { label: field.label, value: value === undefined ? undefined : { text: isDate ? visibleDate(page.l, value, field.type === 'datetime') : value, html: isDate ? time(page.l, value, field.type === 'datetime') : undefined } };
    }
    for (const key of Object.keys(values)) if (!fields[key]) problem(`${source}: the block "${name}" has no field "${key}"`);
    cited.push(...(block.sources ?? []));
    const show = block.show ?? [];
    return clean({
      type: 'block', name, title: block.title, showTitle: show.includes('title'),
      byline: show.includes('byline') && block.authors ? bylineOf(page, block) : undefined,
      review: show.includes('byline') ? reviewOf(page, block) : undefined,
      abstract: show.includes('abstract') ? block.abstract : undefined,
      updated: changesOf(page, block, block.changeInfo ?? 'none').updated,
      leadImage: block.leadImage ? imageFor(page, block.leadImage, block.leadImageShow, 'content') : undefined,
      parts: contentOf(page, content ?? block.body, content === null ? block.source : source, cited, fields, [...stack, name]),
      custom: customOf('page', block.custom, page.l, block.source),
    });
  };

  // --- Structured data and metadata -----------------------------------------------------------------

  const reference = (l, id) => clean({
    '@type': TYPES[authors[id].type], name: authors[id].name, url: authorPages ? urlOf(authorAddress(l, id)) : undefined, honorificPrefix: authors[id].honorificPrefix, jobTitle: authors[id].jobTitle?.[l],
    sameAs: authorPages ? undefined : (authors[id].profiles ?? []).map((p) => p.url),
  });
  const publisher = (page) => {
    const p = config.publisher;
    const about = config.languages[page.l].aboutPage;
    const aboutPage = about && byName[`${page.l}/${about}`];
    const result = { '@type': TYPES[p.type], name: p.name, url: urlOf(aboutPage && !aboutPage.draft ? aboutPage.address : page.l) };
    if (p.logo) {
      const logo = imageFor(page, p.logo, 'none', 'template');
      const key = p.type === 'person' ? 'image' : 'logo';
      result[key] = '';
      later.push(() => { result[key] = logo?.url; });
    }
    if (p.profiles?.length) result.sameAs = p.profiles.map((x) => x.url);
    return result;
  };
  const property = (name, content) => ({ property: name, content: String(content) });
  const social = (type, title, description, url) => [property('og:type', type), property('og:site_name', config.name), property('og:title', title), property('og:description', description), property('og:url', url)];
  const socialImage = (page, image, card) => {
    if (!image) return;
    const at = page.social.length;
    page.social.push(property('og:image', ''));
    later.push(() => page.social.splice(at, 1, property('og:image', image.url), property('og:image:width', image.width), property('og:image:height', image.height), property('og:image:alt', image.alt), ...(card ? [{ name: 'twitter:card', content: 'summary_large_image' }] : [])));
  };

  // The default image for pages without one of their own. Only for previews and in the structured data, never visible
  const { defaultImage } = config;
  if (defaultImage && !mediaData[defaultImage]) problem(`data/site.json: "defaultImage": there is no image ${defaultImage} with metadata in data/media/`);
  const fallback = (page) => {
    if (!defaultImage || !mediaData[defaultImage]) return undefined;
    const image = imageFor(page, defaultImage, 'none', 'template');
    socialImage(page, image, true);
    return image;
  };
  const mainImage = (image) => { const object = { '@type': 'ImageObject', url: '' }; later.push(() => { object.url = image.url; }); return object; };
  const pageData = (page, type, image) => clean({ '@type': type, name: page.title, description: page.description, url: page.canonical, inLanguage: page.l, primaryImageOfPage: mainImage(image) });

  // What every page has. "at" is its logical address, "output" the file
  const frame = (at, l, output, where, more) => {
    const from = output;
    const domain = domainOf(l);
    const page = { kind: 'page', domain, address: at, l, lang: l, from, file: output, where, images: 0, nested: [], strings: strings(l), siteName: config.name, social: [], structuredData: [], alternates: [], breadcrumb: [], custom: {}, parts: [], ...more };
    const link = (address) => linkTo(page, address);
    page.root = from === null ? domain.basePath : relative(from, '', domain).replace(/^\.\/$/, '');
    page.homeUrl = link(l);
    if (titles.has(archiveAddress(l))) page.archiveUrl = link(archiveAddress(l));
    page.feedUrl = relative(from, `${l}/feed.xml`, domain);
    page.link = (target) => {
      const [kind, id] = target.includes(':') && !target.includes('/') ? target.split(':') : [null, target];
      const address = kind === 'category' ? categoryAddress(l, id) : kind === 'tag' ? tagAddress(l, id) : kind === 'author' ? authorAddress(l, id) : kind === 'archive' ? archiveAddress(l) : byName[id.includes('/') && languages.includes(id.split('/')[0]) ? id : `${l}/${id}`]?.address;
      if (!titles.has(address)) throw new Error(`design/: the link to ${target} leads to nothing that is published`);
      return link(address);
    };
    page.external = external;
    page.embed = (html) => embedOf(page, html, (name) => figure(page.image(name, 'credit')));
    page.showsEmbeds = Boolean(config.languages[l].embedOverviewPage) && byName[`${l}/${config.languages[l].embedOverviewPage}`]?.address === at; // also without an embed
    page.embedOverview = overlays ? overviewOfEmbeds(strings(l), page.root, page.showsEmbeds) : undefined;
    page.navigation = (config.languages[l].navigation ?? []).map((entry) => {
      const address = entry.page ? byName[`${l}/${entry.page}`]?.address : entry.category ? categories[entry.category] && categoryAddress(l, entry.category) : entry.tag ? tags[entry.tag] && tagAddress(l, entry.tag) : entry.archive ? archiveAddress(l) : authors[entry.author] && authorAddress(l, entry.author);
      if (!titles.has(address)) problem(`data/site.json: the navigation entry "${entry.label}" (${l}) leads to nothing that is published`);
      return { label: entry.label, href: link(address ?? l), current: address === at };
    });
    page.languages = languages.length < 2 ? [] : languages.map((k) => ({ code: k, label: config.languages[k].label, href: link(more.variants?.[k] ?? k), current: k === l }));
    if (more.crumbs) {
      const trail = [{ label: strings(l).home, address: l }, ...more.crumbs, { label: more.crumb ?? more.title, address: at }];
      page.breadcrumb = trail.map((c, i) => ({ label: c.label, href: i < trail.length - 1 ? link(c.address) : undefined }));
      page.crumbData = { '@type': 'BreadcrumbList', itemListElement: trail.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.label, item: urlOf(c.address) })) };
    }
    return page;
  };
  const summary = (page, items, { elements, order } = { order: 'date' }) => {
    const shows = (element) => !elements || elements.includes(element);
    const navigation = (config.languages[page.l].navigation ?? []).map((entry) => entry.page && byName[`${page.l}/${entry.page}`]?.address);
    return arrange(sorted(items), order, navigation, page.l).map((s) => ({ title: s.title, href: linkTo(page, s.address), date: shows('published') ? time(page.l, s.displayPublished) : undefined, abstract: shows('abstract') ? s.abstract : undefined, source: s }));
  };
  const changed = (s) => s.changes?.[0]?.date ?? s.displayPublished;
  const result = [];

  // --- Pages and articles ---------------------------------------------------------------------------

  // What a country version only shows from its default version counts there
  const canonicalOf = (s) => s.canonical ?? urlOf((s.origin ?? s).address);
  const groupOf = (s) => (groupKey(s) ? pages.filter((x) => groupKey(x) === groupKey(s)) : [s]);
  const ownList = ({ l, items }) => !config.languages[l].fallback || items.some((s) => !s.origin);
  const listed = (s) => s.robotsIndex !== 'noindex' && canonicalOf(s) === urlOf(s.address);
  const buildPage = (s, output) => {
    const { l } = s;
    const t = strings(l);
    const shows = (element) => !s.elements || s.elements.includes(element);
    const description = s.seoDescription ?? s.abstract ?? '';
    const page = frame(s.address, l, output, s.source, {
      kind: s.article ? 'article' : 'page', id: s.id, title: s.title, template: s.template,
      variants: Object.fromEntries(groupOf(s).map((x) => [x.l, x.address])),
      crumbs: s.article ? categories[s.primaryCategory].path.map((c) => ({ label: categories[c].label[l], address: categoryAddress(l, c) })) : undefined,
      seoTitle: s.seoTitle ?? `${s.title} – ${config.name}`, description, canonical: canonicalOf(s),
      robots: `${s.robotsIndex ?? 'index'}, ${s.robotsFollow ?? 'follow'}`, abstract: shows('abstract') ? s.abstract : undefined,
    });
    page.custom = customOf('page', s.custom, l, s.source);
    page.social = social(s.article ? 'article' : 'website', s.title, description, page.canonical);
    const variants = groupOf(s).filter(listed);
    if (variants.length > 1 && listed(s)) {
      page.alternates = languages.flatMap((k) => variants.filter((x) => x.l === k).map((x) => ({ lang: k, href: urlOf(x.address) })));
      for (const x of variants) if (generalCode(x.l, config.languages)) page.alternates.push({ lang: generalCode(x.l, config.languages), href: urlOf(x.address) });
      const main = variants.find((x) => x.l === primary);
      if (main) page.alternates.push({ lang: 'x-default', href: urlOf(main.address) });
    }
    if (s.article) {
      if (shows('byline')) page.byline = bylineOf(page, s);
      if (shows('review')) page.review = reviewOf(page, s);
      page.social.push(property('article:published_time', s.displayPublished));
      if (s.changes?.length) page.social.push(property('article:modified_time', s.changes[0].date));
    }
    if (s.elements) {
      // a layout can show these on pages as well, and the names or the date alone
      page.layout = s.template;
      if (!s.article && shows('byline') && s.authors?.length) page.byline = bylineOf(page, s);
      if (shows('authorNames') && s.authors?.length) page.authorNames = people(page, s.authors);
      if (shows('published')) page.published = time(l, s.displayPublished);
      page.terms = [];
      page.authors = [];
    }
    const info = s.changeInfo ?? config.changeInfo ?? 'date';
    Object.assign(page, changesOf(page, s, info === 'list' && !shows('changes') ? 'count' : info)); // no link to a list that is not there
    if (!shows('updated')) delete page.updated;
    const own = s.leadImage && imageFor(page, s.leadImage, s.leadImageShow, shows('leadImage') ? 'content' : 'template');
    if (own) {
      if (shows('leadImage')) page.leadImage = own;
      socialImage(page, own, true);
    }
    const lead = own || fallback(page);
    const cited = [...(s.sources ?? [])];
    page.parts = contentOf(page, s.body, s.source, cited, {});
    const seen = new Set();
    const unique = cited.filter((c) => { const key = c.url ?? c.title; if (seen.has(key)) return false; seen.add(key); return true; });
    page.sources = (shows('sources') ? unique : []).map((c) => clean({
      title: c.title, link: c.url && external(c.url), details: [c.author, c.publisher, c.year].filter(Boolean).map((x) => esc(x)).concat(c.accessed ? [fill(t.accessed, { date: time(l, c.accessed) })] : []).join(', '),
    }));
    if (s.address === l) page.structuredData.push(publisher(page));
    if (!s.article && lead) page.structuredData.push(pageData(page, 'WebPage', lead));
    if (s.article) {
      page.terms = [
        shows('categories') && { label: t.categories, items: s.categories.map((c) => ({ label: categories[c].path.map((p) => categories[p].label[l]).join(' › '), href: linkTo(page, categoryAddress(l, c)) })) },
        shows('tags') && { label: t.tags, items: (s.tags ?? []).map((g) => ({ label: tags[g].label[l], href: linkTo(page, tagAddress(l, g)) })) },
        shows('hashtags') && { label: t.hashtags, items: (s.hashtags ?? []).map((h) => ({ label: `#${h}` })) },
      ].filter((group) => group?.items?.length);
    }
    if (s.article || s.elements) {
      page.authors = (shows('authors') ? s.authors ?? [] : []).map((id) => ({
        id, name: nameOf(id), href: titles.has(authorAddress(l, id)) ? linkTo(page, authorAddress(l, id)) : undefined, jobTitle: authors[id].jobTitle?.[l], summary: authors[id].summary?.[l],
        image: authors[id].image ? imageFor(page, authors[id].image, 'none', 'portrait') : undefined, custom: customOf('author', authors[id].custom, l, `data/authors/${id}.json`),
      }));
    }
    if (s.article) {
      const data = clean({
        '@type': 'Article', headline: s.title, description: s.abstract, inLanguage: l, image: lead ? [''] : undefined, datePublished: s.displayPublished, dateModified: s.changes?.[0]?.date,
        author: s.authors.map((id) => reference(l, id)), publisher: publisher(page),
        mainEntityOfPage: clean({ '@type': 'WebPage', '@id': page.canonical, reviewedBy: (s.reviewedBy ?? []).map((id) => reference(l, id)), lastReviewed: s.reviewedAt }),
        citation: unique.map((c) => clean({
          '@type': 'CreativeWork', name: c.title, url: c.url, author: c.author?.split(',').map((name) => ({ '@type': 'Person', name: name.trim() })), publisher: c.publisher && { '@type': 'Organization', name: c.publisher },
        })),
      });
      if (lead) later.push(() => { data.image = [lead.url]; });
      page.structuredData.push(data);
    }
    if (page.crumbData) page.structuredData.push(page.crumbData);
    result.push(page);
  };
  for (const s of pages) buildPage(s, fileOf(s.address));
  if (rootPage !== 'redirect') for (const d of domains) buildPage(byName[`${d.primary}/index.md`], 'index.html');

  const archiveLinks = (page, list) => (list.length ? list.map((a) => ({ label: a.label, href: linkTo(page, a.address) })) : undefined);
  // An archive page with nothing of its own country counts in the default version, if that has the same one
  const archiveCanonical = (a) => {
    if (ownList(a)) return urlOf(a.address);
    const other = archives.find((x) => x.l === config.languages[a.l].fallback && x.of.kind === a.of.kind && x.of.id === a.of.id && x.period === a.period);
    return urlOf((other ?? a).address);
  };

  // --- Authors and overviews --------------------------------------------------------------------------

  for (const { l, id, shown, archives: own, items, address } of profiles) {
    const a = authors[id];
    const text = a.summary?.[l] ?? '';
    if (!text) problem(`data/authors/${id}.json: "summary" in the language ${l} is missing`);
    const page = frame(address, l, fileOf(address), `data/authors/${id}.json`, {
      kind: 'author', id, title: nameOf(id), crumbs: [], variants: Object.fromEntries(profiles.filter((p) => p.id === id).map((p) => [p.l, p.address])),
      seoTitle: `${nameOf(id)} – ${config.name}`, description: text, canonical: urlOf(ownList({ l, items }) ? address : authorAddress(config.languages[l].fallback, id)), robots: 'index, follow', abstract: text,
    });
    page.custom = customOf('author', a.custom, l, page.where);
    page.social = social('profile', page.title, text, page.canonical);
    let common;
    if (a.image) { page.leadImage = imageFor(page, a.image, undefined, 'content'); socialImage(page, page.leadImage, false); } else common = fallback(page);
    const known = new Set(overviews.filter((o) => o.l === l && o.kind === 'category').map((o) => o.id));
    page.profile = clean({
      jobTitle: a.jobTitle?.[l], affiliation: a.affiliation && clean({ name: a.affiliation.name, link: a.affiliation.url && external(a.affiliation.url) }),
      bio: (a.bio?.[l] ?? '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean),
      expertise: (a.expertise ?? []).map((e) => clean({ label: e.label[l], href: known.has(e.category) ? linkTo(page, categoryAddress(l, e.category)) : undefined })),
      experience: a.experience?.[l],
      credentials: (a.credentials ?? []).map((c) => clean({ name: c.name[l], link: c.url && external(c.url), details: [c.issuer, c.year].filter(Boolean).join(', ') })),
      profiles: (a.profiles ?? []).map((p) => ({ label: p.label, link: external(p.url, 'me') })),
    });
    [page.articles, page.reviewed] = shown.map((list) => summary(page, list));
    page.archive = archiveLinks(page, own);
    const person = a.type === 'person';
    const entity = clean({
      ...reference(l, id), description: text, image: page.leadImage ? 'image' : undefined, sameAs: (a.profiles ?? []).map((p) => p.url), knowsAbout: (a.expertise ?? []).map((e) => e.label[l]),
      worksFor: person && a.affiliation ? clean({ '@type': 'Organization', name: a.affiliation.name, url: a.affiliation.url }) : undefined,
      hasCredential: person ? (a.credentials ?? []).map((c) => clean({ '@type': 'EducationalOccupationalCredential', name: c.name[l], url: c.url, recognizedBy: c.issuer && { '@type': 'Organization', name: c.issuer } })) : undefined,
    });
    if (page.leadImage) later.push(() => { entity.image = page.leadImage.url; });
    page.structuredData.push(clean({ '@type': 'ProfilePage', url: page.canonical, inLanguage: l, primaryImageOfPage: common && mainImage(common), mainEntity: entity }), page.crumbData);
    result.push(page);
  }
  for (const { l, kind, id, entry, items, shown, archives: periods, own, address } of overviews) {
    const title = entry.label[l];
    const description = entry.description?.[l];
    const page = frame(address, l, fileOf(address), `${kind} ${id}`, {
      kind: kind === 'all' ? 'archive' : kind, id, title, variants: Object.fromEntries(overviews.filter((o) => o.kind === kind && o.id === id).map((o) => [o.l, o.address])),
      crumbs: kind === 'category' ? entry.path.slice(0, -1).map((c) => ({ label: categories[c].label[l], address: categoryAddress(l, c) })) : [],
      seoTitle: `${title} – ${config.name}`, description: description ?? strings(l).overview.replace('{name}', title), canonical: urlOf(ownList({ l, items }) ? address : { category: categoryAddress, tag: tagAddress, all: archiveAddress }[kind](config.languages[l].fallback, id)), robots: 'index, follow', abstract: description,
    });
    page.social = social('website', title, page.description, page.canonical);
    const common = fallback(page);
    if (common) page.structuredData.push(pageData(page, 'CollectionPage', common));
    page.subcategories = kind === 'category' ? overviews.filter((o) => o.l === l && o.kind === 'category' && o.entry.path.at(-2) === id).map((o) => ({ label: o.entry.label[l], href: linkTo(page, o.address) })) : [];
    if (own.problem) { problem(`config/layouts.json: it is not clear what the overview of the ${kind} "${id}" (${l}) shows, ${own.problem}`); continue; }
    page.articles = summary(page, shown[0], own);
    page.reviewed = [];
    page.archive = archiveLinks(page, periods);
    page.structuredData.push(page.crumbData);
    result.push(page);
  }
  for (const a of archives) {
    const { l, of, period, label, address } = a;
    const [kind, name] = of.kind ? [of.kind, of.entry.label[l]] : ['author', nameOf(of.id)];
    const text = (key) => strings(l)[key].replace('{name}', name).replace('{period}', label);
    const siblings = (of.kind ? overviews : profiles).filter((o) => o.kind === of.kind && o.id === of.id);
    const page = frame(address, l, fileOf(address), `archive page of ${kind} ${of.id}`, {
      kind: 'archive', id: of.id, period, title: text('archiveTitle'), crumb: label, variants: Object.fromEntries(siblings.map((o) => [o.l, (o.archives.find((x) => x.period === period) ?? o).address])),
      crumbs: [...(of.kind === 'category' ? of.entry.path.slice(0, -1).map((c) => ({ label: categories[c].label[l], address: categoryAddress(l, c) })) : []), { label: name, address: of.address }],
      seoTitle: `${text('archiveTitle')} – ${config.name}`, description: text('archiveDescription'), canonical: archiveCanonical(a), robots: 'index, follow',
    });
    page.social = social('website', page.title, page.description, page.canonical);
    const common = fallback(page);
    if (common) page.structuredData.push(pageData(page, 'CollectionPage', common));
    [page.articles, page.reviewed = []] = a.lists.map((list) => summary(page, list, of.own.problem ? undefined : of.own));
    const at = of.archives.indexOf(a);
    page.archive = [['archiveNewer', of.archives[at - 1]], ['archiveOlder', of.archives[at + 1]]].filter(([, x]) => x).map(([key, x]) => ({ label: strings(l)[key].replace('{period}', x.label), href: linkTo(page, x.address) }));
    if (!page.archive.length) delete page.archive;
    page.structuredData.push(page.crumbData);
    result.push(page);
  }

  // --- Other files ------------------------------------------------------------------------------------

  const redirects = [];
  const redirect = (domain, output, address, label) => redirects.push({ kind: 'redirect', domain, lang: address.split('/')[0], l: address.split('/')[0], file: output, from: output, target: linkTo({ domain, from: output }, address), canonical: urlOf(address), siteName: config.name, title: label });
  if (rootPage === 'redirect') for (const d of domains) redirect(d, 'index.html', d.primary, config.languages[d.primary].label);
  for (const rule of await json('data/redirects.json', [])) {
    if (titles.has(rule.from)) problem(`data/redirects.json: ${rule.from} is in use`);
    if (rule.to === undefined) continue;
    if (!titles.has(rule.to)) problem(`data/redirects.json: ${rule.from} leads to ${rule.to}, which does not exist`);
    else if (settings.forwardingPages) redirect(domainAt(rule.from), fileOf(rule.from), rule.to, titles.get(rule.to).title);
  }
  if (settings.errorPage) {
    if (result.some((page) => page.file === settings.errorPage)) problem(`design/nocms.json: the address of the error page ${settings.errorPage} is in use`);
    for (const { primary: l } of domains) {
      const notFound = frame(null, l, null, 'error page', {
        kind: 'notFound', title: strings(l).notFound, seoTitle: `${strings(l).notFound} – ${config.name}`, description: strings(l).notFoundText, robots: 'noindex, follow', abstract: strings(l).notFoundText,
      });
      notFound.file = settings.errorPage;
      result.push(notFound);
    }
  }

  // images of the design, such as a logo: page.image('logo.svg')
  for (const page of result) {
    page.image = (name, show = 'none') => {
      const image = imageFor(page, name, show, 'template');
      if (!image) throw new Error(`design/: there is no image ${name} with metadata in data/media/`);
      if (!sizes[name]) throw new Error(`design/: name the image ${name} in "templateImages" in design/nocms.json`);
      stop();
      later.pop()();
      return image;
    };
  }
  for (const name of settings.templateImages ?? []) { if (mediaData[name]) { used.add(name); for (const d of domains) d.images.add(name); } else problem(`design/nocms.json: there is no image ${name} with metadata in data/media/`); }
  stop();
  await Promise.all([...used].map(async (name) => { sizes[name] = await images.get(name, mediaData[name]); }));
  for (const step of later.splice(0)) step();
  const nested = (page, parts) => { for (const part of parts) { if (part.type === 'html') part.html = part.html.replace(/<!--nocms-image-(\d+)-->/g, (_, i) => figure(page.nested[i])); if (part.parts) nested(page, part.parts); } };
  for (const page of result) nested(page, page.parts);

  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<!-- Made with Text-Centipede NoCMS -->\n';
  const latest = (items) => items.map(changed).sort(newest)[0];
  const inside = (d) => (x) => d.languages.includes(x.l);
  const entriesOf = (d) => [
    ...pages.filter((s) => listed(s) && inside(d)(s)).map((s) => [urlOf(s.address), changed(s), s.article && s.displayPublished]),
    ...[...overviews, ...profiles].filter((x) => inside(d)(x) && ownList(x)).map((x) => [urlOf(x.address), latest(x.shown.flat())]),
    ...archives.filter((x) => inside(d)(x) && archiveCanonical(x) === urlOf(x.address)).map((x) => [urlOf(x.address), latest(x.items), x.items[0].displayPublished]),
  ].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  for (const d of domains) {
    const entries = entriesOf(d);
    const lastmod = (date) => (date ? `\n    <lastmod>${date}</lastmod>` : '');
    const sitemap = (name, list) => d.files.set(name, `${xml}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${list.map(([url, date]) => `  <url>\n    <loc>${esc(url)}</loc>${lastmod(date)}\n  </url>\n`).join('')}</urlset>\n`);
    if (UNITS.includes(config.sitemapSplit)) {
      // articles and archive pages by month or week, everything else together. sitemap.xml names the parts
      const groups = Map.groupBy(entries, ([, , date]) => (date ? periodOf(date, config.sitemapSplit, config.timeZone) : 'pages'));
      const names = [...groups.keys()].sort((a, b) => (a === 'pages' ? -1 : b === 'pages' ? 1 : a < b ? 1 : -1));
      for (const name of names) sitemap(`sitemap-${name}.xml`, groups.get(name));
      d.files.set('sitemap.xml', `${xml}<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${names.map((name) => `  <sitemap>\n    <loc>${esc(`${d.base}/sitemap-${name}.xml`)}</loc>${lastmod(groups.get(name).map(([, date]) => date).filter(Boolean).sort(newest)[0])}\n  </sitemap>\n`).join('')}</sitemapindex>\n`);
    } else sitemap('sitemap.xml', entries);
    if (overlays) d.files.set('embeds.js', script);
    d.files.set('robots.txt', `# Made with Text-Centipede NoCMS\nUser-agent: *\nAllow: /\n\nSitemap: ${d.base}/sitemap.xml\n`);
  }
  const feedDate = (value) => {
    const [, y, m, d, clock, offset] = /^(\d{4})-(\d\d)-(\d\d)T([\d:]{8})(Z|[+-]\d\d:\d\d)$/.exec(value) ?? [];
    if (!y) { problem(`Not a valid point in time: ${value}`); return ''; }
    const day = new Date(Date.UTC(y, m - 1, d));
    return `${day.toUTCString().slice(0, 16)} ${clock} ${offset === 'Z' ? '+0000' : offset.replace(':', '')}`;
  };
  for (const l of languages) {
    const items = sorted(articles(l)).slice(0, settings.feedLength).map((s) => {
      const terms = [...s.categories.map((c) => categories[c].label[l]), ...(s.tags ?? []).map((g) => tags[g].label[l])];
      return `    <item>\n      <title>${esc(s.title)}</title>\n      <link>${esc(urlOf(s.address))}</link>\n      <guid isPermaLink="false">${esc(s.id)}</guid>\n      <description>${esc(s.abstract)}</description>\n${terms.map((c) => `      <category>${esc(c)}</category>\n`).join('')}      <pubDate>${feedDate(s.displayPublished)}</pubDate>\n    </item>\n`;
    });
    domainOf(l).files.set(`${l}/feed.xml`, `${xml}<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n    <title>${esc(config.name)}</title>\n    <link>${esc(urlOf(l))}</link>\n    <description>${esc(config.languages[l].description ?? '')}</description>\n    <language>${l}</language>\n    <atom:link href="${esc(`${domainOf(l).base}/${l}/feed.xml`)}" rel="self" type="application/rss+xml"/>\n${items.join('')}  </channel>\n</rss>\n`);
  }
  stop();
  return { config, settings, domains, pages: [...result, ...redirects], images };
}
