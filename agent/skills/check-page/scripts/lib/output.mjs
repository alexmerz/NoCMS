// Checks of the output in www-public/ against the source
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { decode, imageSize, letters, listFiles, markdown, parseHtml, readText, xmlProblem } from './read.mjs';
import { covered, codeIn, hostsOfCss, hostsOfHtml, hostsOfScript, parseHtml as parse } from './embeds.mjs';
import { UNITS, periodOf } from './periods.mjs';
import { generalCode } from './regions.mjs';
import { safeDecode } from './source.mjs';

const TIME = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(Z|[+-]\d\d:\d\d)$/;
const host = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };
const newest = (a, b) => Date.parse(b) - Date.parse(a);

export function checkOutput(site, tools) {
  const outputs = site.domains.map((d) => ({ ...d, files: new Set(listFiles(site.file(d.directory))), basePath: new URL(`${d.base}/`).pathname }));
  for (const domain of outputs) checkDomain(site, domain, outputs, tools);
  const wanted = outputs.map((d) => d.directory);
  for (const name of new Set(listFiles(site.file('www-domains')).map((f) => `www-domains/${f.split('/')[0]}`))) if (!wanted.includes(name)) tools.report('output-domains', name, 'is not a domain with pages of its own (any more)');
}

function checkDomain(site, domain, outputs, { report, note, left }) {
  const { config, languages } = site;
  const { base, files, basePath, directory: W } = domain;
  const O = site.file(W);
  const here = (x) => domain.languages.includes(x.l);
  const pagesHere = site.livePages.filter(here);
  const ruleHere = (r) => site.domainOf(r.from) === site.domains[outputs.indexOf(domain)];
  if (!files.size) { report('output-domains', W, `there is no output for ${base}`); return; }
  const at = (name) => path.join(O, name);
  const astro = config.render === 'astro' ? site.json('design/nocms.json', {}) : {};

  // --- What there should be ---
  const canonical = site.canonicalOf;
  const listed = (p) => p.robotsIndex !== 'noindex' && canonical(p) === site.urlOf(p.address);
  const home = (l) => ({ name: config.languages[l].strings?.home, url: site.urlOf(l) });
  const nameOfList = (o) => (o.kind === 'all' ? 'the whole website' : `${o.kind} ${o.id}`);
  const crumb = (l, id) => ({ name: site.categories[id]?.label?.[l], url: site.urlOf(site.categoryAddress(l, id)) });
  const expected = new Map();
  for (const p of pagesHere) {
    const group = site.groupOf(p);
    const variants = group.filter(listed);
    const alternates = variants.length > 1 && listed(p) ? [...variants.flatMap((x) => [x.l, generalCode(x.l, config.languages)].filter(Boolean).map((code) => [code, site.urlOf(x.address)])), ...variants.filter((x) => x.l === site.primary).map((x) => ['x-default', site.urlOf(x.address)])] : [];
    const page = {
      kind: p.type, source: p, where: p.where, l: p.l, title: p.title, seoTitle: p.seoTitle ?? `${p.title} – ${config.name}`, description: p.seoDescription ?? p.abstract, canonical: canonical(p), url: site.urlOf(p.address),
      robots: `${p.robotsIndex ?? 'index'}, ${p.robotsFollow ?? 'follow'}`, variants: Object.fromEntries(group.map((x) => [x.l, x.address])), alternates, address: p.address,
      trail: p.article ? [home(p.l), ...(site.categories[p.primaryCategory]?.path ?? []).map((c) => crumb(p.l, c)), { name: p.title, url: site.urlOf(p.address) }] : null,
      data: p.article ? ['Article', 'BreadcrumbList'] : p.address === p.l ? [config.publisher?.type === 'person' ? 'Person' : 'Organization'] : [],
    };
    if (!p.article && (p.leadImage || config.defaultImage)) page.data.push('WebPage');
    expected.set(site.fileOf(p.address), page);
    if (p.address === domain.primary && site.rootPage !== 'redirect') expected.set('index.html', page);
  }
  for (const o of site.overviews.filter(here)) {
    const title = o.entry.label?.[o.l];
    const description = o.entry.description?.[o.l] ?? config.languages[o.l].strings?.overview?.replace('{name}', title);
    expected.set(site.fileOf(o.address), {
      kind: o.kind, l: o.l, where: nameOfList(o), items: o.shown, all: o.items, archives: o.archives, layout: o.layout, title, seoTitle: `${title} – ${config.name}`, description, canonical: canonical(o), url: site.urlOf(o.address), robots: 'index, follow', alternates: [], address: o.address,
      variants: Object.fromEntries(site.overviews.filter((x) => x.kind === o.kind && x.id === o.id).map((x) => [x.l, x.address])), data: [...(config.defaultImage ? ['CollectionPage'] : []), 'BreadcrumbList'],
      trail: [home(o.l), ...(o.kind === 'category' ? o.entry.path.slice(0, -1).map((c) => crumb(o.l, c)) : []), { name: title, url: site.urlOf(o.address) }],
    });
  }
  for (const a of site.profiles.filter(here)) {
    const title = site.nameOf(a.id);
    expected.set(site.fileOf(a.address), {
      kind: 'author', id: a.id, l: a.l, where: `data/authors/${a.id}.json`, items: a.shown, archives: a.archives, title, seoTitle: `${title} – ${config.name}`, description: site.authors[a.id].summary?.[a.l], canonical: canonical(a), url: site.urlOf(a.address), robots: 'index, follow', alternates: [],
      address: a.address, variants: Object.fromEntries(site.profiles.filter((x) => x.id === a.id).map((x) => [x.l, x.address])), data: ['ProfilePage', 'BreadcrumbList'], trail: [home(a.l), { name: title, url: site.urlOf(a.address) }],
    });
  }
  for (const a of site.archives.filter(here)) {
    const { of, l, period, label } = a;
    const name = of.kind === 'author' ? site.nameOf(of.id) : of.entry.label?.[l];
    const text = (key) => (config.languages[l].strings?.[key] ?? '').replace('{name}', name).replace('{period}', label);
    const siblings = [...site.overviews, ...site.profiles].filter((x) => x.kind === of.kind && x.id === of.id);
    const at = of.archives.indexOf(a);
    expected.set(site.fileOf(a.address), {
      kind: 'archive', l, where: `archive page of ${nameOfList(of)}`, items: a.items, archives: [of.archives[at - 1], of.archives[at + 1]].filter(Boolean), layout: a.layout, title: text('archiveTitle'), seoTitle: `${text('archiveTitle')} – ${config.name}`, description: text('archiveDescription'),
      canonical: canonical(a), url: site.urlOf(a.address), robots: 'index, follow', alternates: [], address: a.address, variants: Object.fromEntries(siblings.map((x) => [x.l, (x.archives.find((y) => y.period === period) ?? x).address])), data: [...(config.defaultImage ? ['CollectionPage'] : []), 'BreadcrumbList'],
      trail: [home(l), ...(of.kind === 'category' ? of.entry.path.slice(0, -1).map((c) => crumb(l, c)) : []), { name, url: site.urlOf(of.address) }, { name: label, url: site.urlOf(a.address) }],
    });
  }
  const redirects = new Map();
  if (site.rootPage === 'redirect') redirects.set('index.html', { to: domain.primary, id: 'output-root' });
  if (site.requirement.pages === 'yes') for (const r of site.redirects.filter(ruleHere)) if (r.to !== undefined) redirects.set(site.fileOf(r.from), { to: r.to, id: 'output-forwarding' });
  const errorPage = site.requirement.errorPage && site.requirement.errorPage !== 'none' ? site.requirement.errorPage.replace(/^\//, '') : null;

  // --- Which files exist ---
  const drafts = new Map(site.pages.filter((p) => !p.live && p.address).map((p) => [site.fileOf(p.address), p.where]));
  const gone = new Set(site.redirects.filter((r) => r.status === 410 && ruleHere(r)).map((r) => site.fileOf(r.from)));
  const html = [...files].filter((f) => f.endsWith('.html'));
  for (const [f, page] of expected) if (!files.has(f)) report({ category: 'output-overviews', tag: 'output-overviews', author: 'output-authors', archive: 'output-archives', all: 'output-archives' }[page.kind] ?? (f === 'index.html' ? 'output-root' : 'output-pages'), page.where, `the page is missing in the output: ${f}`);
  for (const f of html) {
    if (expected.has(f) || redirects.has(f) || f === errorPage) continue;
    if (gone.has(f)) report('output-gone', `${W}/${f}`, 'the address has the status 410, but there is still a page');
    else if (drafts.has(f)) report('output-unpublished', `${W}/${f}`, `${drafts.get(f)} is not published`);
    else report('output-orphans', `${W}/${f}`, 'there is no source for this page');
  }
  if (!site.requirement.pages) left('output-forwarding');
  if (!site.requirement.errorPage) left('output-error-page');

  // --- All pages ---
  const docs = new Map();
  for (const f of html) docs.set(f, parseHtml(readText(at(f))));
  const pageUrl = (f) => `${base}/${f.replace(/(^|\/)index\.html$/, '$1')}`;
  const toFile = (url, at = domain) => { const p = safeDecode(url.pathname); if (!p.startsWith(at.basePath)) return null; const rest = p.slice(at.basePath.length); return rest === '' || rest.endsWith('/') ? `${rest}index.html` : rest; };
  const wrongStart = new Map(outputs.flatMap((d) => [`${d.base}/`, `${d.base}/${d.primary}/`].map((u) => [u, site.urlOf(d.primary)])).filter(([u, right]) => u !== right));
  const internalHosts = new Set([...outputs.map((d) => d.base), ...site.forwarded].map(host));
  const refresh = (doc) => doc.first((e) => e.tag === 'meta' && e.attrs['http-equiv']?.toLowerCase() === 'refresh');
  const meta = (doc, key) => doc.first((e) => e.tag === 'meta' && (e.attrs.name === key || e.attrs.property === key))?.attrs.content;
  const squash = (t) => (t ?? '').replace(/\s+/g, ' ').trim();
  const hiddenTexts = { list: new Map(), push([text, what]) { if (!this.list.has(text)) this.list.set(text, what); } };
  const hiddenTimes = new Map();
  const publicTimes = new Set([...site.pages, ...Object.values(site.blocks)].flatMap((p) => [p.displayPublished, p.reviewedAt, ...(p.changes ?? []).map((c) => c?.date), ...(p.sources ?? []).map((s) => s?.accessed)]).filter(Boolean));
  for (const p of [...site.pages, ...Object.values(site.blocks)]) {
    for (const key of ['searchIntent', 'recheckNote', 'useWhen']) if (letters(p[key] ?? '').length > 14) hiddenTexts.push([letters(p[key]), `"${key}" of ${p.where}`]);
    for (const key of ['lastModified', 'firstPublished', 'publishAt']) if (p[key] && !publicTimes.has(p[key])) hiddenTimes.set(p[key], `"${key}" of ${p.where}`);
    if (p.mode === 'generated') for (const c of p.md.chunks) if (c.text && letters(c.text).length > 14) hiddenTexts.push([letters(c.text), `the instruction of ${p.where}`]);
  }
  for (const [id, c] of Object.entries(site.blockCategories)) for (const d of Object.values(c.description ?? {})) if (letters(d).length > 14) hiddenTexts.push([letters(d), `the description of the block category "${id}"`]);

  const internal = Object.values(site.json('config/editors.json', {})).map((e) => letters(e.responsibility ?? '')).filter((t) => t.length > 14);

  for (const [f, doc] of docs) {
    const where = `${W}/${f}`;
    const url = pageUrl(f);
    const isRedirect = Boolean(refresh(doc));
    const raw = readText(at(f));
    if (doc.problems.length) report('output-links', where, `the HTML is damaged: ${doc.problems[0]}`);
    const whole = letters(decode(raw));
    for (const [text, what] of hiddenTexts.list) if (whole.includes(text)) report('output-internal', where, `contains ${what}`);
    for (const [time] of raw.matchAll(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:Z|[+-]\d\d:\d\d)/g)) if (hiddenTimes.has(time)) report('output-internal', where, `contains ${hiddenTimes.get(time)}`);
    if (internal.some((t) => whole.includes(t))) report('editors', where, 'contains text from config/editors.json');
    const code = (e) => ['code', 'pre', 'script', 'style'].includes(e.tag);
    const visible = doc.elements.length ? doc.text(undefined, code) + doc.elements.flatMap((e) => (code(e) ? [] : Object.values(e.attrs))).join('\n') : '';
    const placeholder = /\{\{[^{}\n]*\}\}/.exec(visible);
    if (placeholder) report('output-placeholders', where, `a placeholder is left: ${placeholder[0].slice(0, 60)}`);

    // links and files
    const main = doc.first('main');
    for (const e of doc.elements) {
      const targets = [];
      if (['a', 'link', 'area'].includes(e.tag) && e.attrs.href !== undefined && !/\b(canonical|alternate)\b/.test(e.attrs.rel ?? '')) targets.push(e.attrs.href);
      if (['img', 'script', 'source', 'video', 'audio', 'iframe'].includes(e.tag) && e.attrs.src) targets.push(e.attrs.src);
      if (e.attrs.srcset) targets.push(...e.attrs.srcset.split(/,\s+/).map((x) => x.trim().split(/\s+/)[0]));
      for (const target of targets) {
        let to;
        try { to = new URL(target, url); } catch { report('output-links', where, `the address cannot be read: ${target}`); continue; }
        if (!/^https?:$/.test(to.protocol)) continue;
        if (site.forwarded.some((u) => host(u) === host(to.href))) { report('output-link-form', where, `${target} leads to a domain that only redirects`); continue; }
        const there = host(to.href) === host(base) ? domain : outputs.find((d) => host(d.base) === host(to.href));
        if (!there) continue;
        const goal = toFile(to, there);
        if (goal === null) continue;
        if (there !== domain) {
          if (!there.files.has(goal)) report('output-links', where, `${target} leads to nothing in ${there.directory}/`);
          else if (wrongStart.has(to.origin + to.pathname)) report('output-root-url', where, `${target} should be ${wrongStart.get(to.origin + to.pathname)}`);
          continue;
        }
        if (site.requirement.images === 'url' && e.tag === 'img' && !files.has(goal)) continue;
        if (!files.has(goal)) {
          const other = [...files].find((x) => x.toLowerCase() === goal.toLowerCase());
          report('output-links', where, `${target} leads to nothing${other ? `, but there is ${other}` : ''}`);
          continue;
        }
        if (e.tag !== 'a') continue;
        if (to.hash && to.hash !== '#' && docs.has(goal)) { const id = safeDecode(to.hash.slice(1)); if (!docs.get(goal).first((x) => x.attrs.id === id || x.attrs.name === id)) report('output-links', where, `the anchor ${target} does not exist`); }
        if (isRedirect || target.startsWith('#')) continue;
        if (/\.md$/.test(to.pathname) || (docs.has(goal) && refresh(docs.get(goal))) || (config.urlStyle !== 'file' && /index\.html$/.test(to.pathname))) report('output-link-form', where, `${target} should lead directly to the page`);
        if (wrongStart.has(to.origin + to.pathname)) report('output-root-url', where, `${target} should be ${wrongStart.get(to.origin + to.pathname)}`);
      }
      if (e.tag === 'a' && main && doc.inside(e, main)) {
        const external = /^https?:/i.test(e.attrs.href ?? '') && !internalHosts.has(host(e.attrs.href));
        const rel = (e.attrs.rel ?? '').split(/\s+/);
        if (external && config.externalLinksNewTab !== false) { if (e.attrs.target !== '_blank' || !rel.includes('noopener')) report('output-external', where, `${e.attrs.href} needs target="_blank" and rel="noopener"`); } else if (e.attrs.target) report('output-external', where, `${e.attrs.href} must not have a "target"`);
      }
    }
  }

  // --- Forwarding pages, start page, error page ---
  for (const [f, { to, id }] of redirects) {
    const doc = docs.get(f);
    if (!doc) { report(id, `${W}/${f}`, 'the page forwarding to the new address is missing'); continue; }
    const target = /url=\s*['"]?([^'"]+)/i.exec(refresh(doc)?.attrs.content ?? '')?.[1];
    if (!target || new URL(target, pageUrl(f)).href !== site.urlOf(to)) report(id, `${W}/${f}`, `the page must forward to ${site.urlOf(to)}, it leads to ${target ?? 'nothing'}`);
  }
  if (site.requirement.pages === 'no') for (const r of site.redirects.filter(ruleHere)) if (r.to !== undefined && docs.has(site.fileOf(r.from))) report('output-forwarding', `${W}/${site.fileOf(r.from)}`, 'the routing module wants no forwarding pages');
  const root = docs.get('index.html');
  const second = docs.get(`${domain.primary}/index.html`);
  if (site.rootPage !== 'redirect' && root && second) {
    const shape = (doc, f) => JSON.stringify([doc.elements.map((e) => [e.tag, Object.entries(e.attrs).filter(([k]) => !/^data-astro/.test(k)).map(([k, v]) => [k, (k === 'href' || k === 'src') && !v.startsWith('#') ? new URL(v, pageUrl(f)).href : k === 'srcset' ? v.split(/,\s+/).map((x) => { const [u, w] = x.trim().split(/\s+/); return [new URL(u, pageUrl(f)).href, w]; }) : v])]), squash(doc.text(undefined))]);
    if (shape(root, 'index.html') !== shape(second, `${domain.primary}/index.html`)) report('output-root', `${W}/index.html`, `differs from ${W}/${domain.primary}/index.html`);
  }
  if (errorPage) {
    const doc = docs.get(errorPage);
    if (!doc) report('output-error-page', `${W}/${errorPage}`, 'the page for unknown addresses is missing');
    else {
      if (!/noindex/.test(meta(doc, 'robots') ?? '')) report('output-error-page', `${W}/${errorPage}`, '"noindex" is missing');
      for (const e of doc.elements) { const v = e.attrs.href ?? e.attrs.src; if (v && !/^(#|\/|[a-z][a-z0-9+.-]*:)/i.test(v)) { report('output-error-page', `${W}/${errorPage}`, `the link is relative: ${v}`); break; } }
    }
  }

  // --- Structured data as described by the render module; of images only that there is a full address ---
  const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length)));
  const kindOf = (x) => (x?.type === 'person' ? 'Person' : 'Organization');
  const reference = (l, id) => { const a = site.authors[id] ?? {}; const person = a.type === 'person'; return clean({ '@type': kindOf(a), name: a.name, url: site.authorPages ? site.urlOf(site.authorAddress(l, id)) : undefined, honorificPrefix: person ? a.honorificPrefix : undefined, jobTitle: person ? a.jobTitle?.[l] : undefined, sameAs: site.authorPages ? undefined : (a.profiles ?? []).map((p) => p.url) }); };
  const publisher = (l) => {
    const p = config.publisher ?? {};
    const about = config.languages[l].aboutPage && site.byName[`${l}/${config.languages[l].aboutPage}`];
    return clean({ '@type': kindOf(p), name: p.name, url: site.urlOf(about ? about.address : l), [p.type === 'person' ? 'image' : 'logo']: p.logo && 'image', sameAs: (p.profiles ?? []).map((x) => x.url) });
  };
  const organization = (name, url) => name && clean({ '@type': 'Organization', name, url });
  const structured = {
    Article: (page, s, cited) => clean({
      headline: s.title, description: s.abstract, inLanguage: page.l, image: (s.leadImage || config.defaultImage) && ['image'], datePublished: s.displayPublished, author: (s.authors ?? []).map((id) => reference(page.l, id)), publisher: publisher(page.l),
      mainEntityOfPage: clean({ '@type': 'WebPage', '@id': page.canonical, reviewedBy: (s.reviewedBy ?? []).map((id) => reference(page.l, id)), lastReviewed: s.reviewedAt }),
      citation: [...new Map(cited.map((c) => [c.url ?? c.title, c])).values()].map((c) => clean({ '@type': 'CreativeWork', name: c.title, url: c.url, author: c.author?.split(',').map((n) => ({ '@type': 'Person', name: n.trim() })), publisher: organization(c.publisher) })),
    }),
    page: (page) => clean({ name: page.title, description: page.description, url: page.canonical, inLanguage: page.l, primaryImageOfPage: { '@type': 'ImageObject', url: 'image' } }),
    ProfilePage: (page, id) => {
      const [a, l] = [site.authors[id], page.l];
      const person = a.type === 'person';
      return { url: page.canonical, inLanguage: l, ...(config.defaultImage && !a.image && { primaryImageOfPage: { '@type': 'ImageObject', url: 'image' } }), mainEntity: clean({
        ...reference(l, id), description: a.summary?.[l], image: a.image && 'image', sameAs: (a.profiles ?? []).map((p) => p.url), knowsAbout: (a.expertise ?? []).map((e) => e.label?.[l]), worksFor: person ? organization(a.affiliation?.name, a.affiliation?.url) : undefined,
        hasCredential: person ? (a.credentials ?? []).map((c) => clean({ '@type': 'EducationalOccupationalCredential', name: c.name?.[l], url: c.url, recognizedBy: organization(c.issuer) })) : undefined,
      }) };
    },
  };
  // The first difference as [path, is, should]
  const difference = (is, should, at = '') => {
    if (/(^|\.)(image|logo|primaryImageOfPage\.url)(\.0)?$/.test(at) && typeof is === 'string') return should === 'image' && /^https?:\/\//.test(is) ? null : [at, is, should ?? 'nothing'];
    if (is === null || should === null || typeof is !== 'object' || typeof should !== 'object') return is === should ? null : [at, is, should];
    for (const k of new Set([...Object.keys(should), ...Object.keys(is)])) { const d = difference(is[k], should[k], at ? `${at}.${k}` : k); if (d) return d; }
    return null;
  };
  const compare = (where, data, type, should) => {
    const { '@context': context, '@type': _, dateModified, ...is } = data.find((d) => d['@type'] === type) ?? {};
    if (!context) return; // missing, reported already
    const d = difference(is, should);
    const show = (v) => (v === undefined ? 'nothing' : JSON.stringify(v).slice(0, 90));
    if (d) report(/^author\b/.test(d[0]) ? 'output-byline' : 'output-structured-data', where, `"${d[0]}" of "${type}" is ${show(d[1])}, expected ${show(d[2])}`);
  };

  // --- Every page compared with its source ---
  for (const [f, page] of expected) {
    const doc = docs.get(f);
    if (!doc) continue;
    const where = `${W}/${f}`;
    const declared = page.source?.elements; // of a layout of the user
    const shows = (...elements) => !declared || elements.some((e) => declared.includes(e));
    const own = page.source?.own && !declared ? note : report; // it is not known what a template without a layout shows
    const main = doc.first('main') ?? doc.first('body');
    const text = letters(doc.text(main));
    const { l, source: s } = page;
    const absolute = (href) => new URL(href, pageUrl(f)).href;
    const differs = (id, what, is, should) => { if (squash(is) !== squash(should)) report(id, where, `${what} is "${squash(is).slice(0, 90)}", expected "${squash(should).slice(0, 90)}"`); };
    if (refresh(doc)) { report('output-pages', where, 'only forwards instead of showing the content'); continue; }
    differs('output-lang', 'the language', doc.first('html')?.attrs.lang, l);
    differs('output-metadata', '<title>', doc.first('title') && doc.text(doc.first('title')), page.seoTitle);
    differs('output-metadata', 'the description', meta(doc, 'description'), page.description);
    const h1 = doc.all('h1');
    if (h1.length !== 1 || squash(doc.text(h1[0])) !== squash(page.title)) own('output-metadata', where, `there must be exactly one <h1> with the title "${page.title}"`);
    for (const [key, value] of [['og:title', page.title], ['og:description', page.description], ['og:url', page.canonical], ['og:type', { article: 'article', author: 'profile' }[page.kind] ?? 'website']]) differs('output-metadata', key, meta(doc, key), value);
    differs('output-canonical', 'the canonical URL', doc.first((e) => e.tag === 'link' && e.attrs.rel === 'canonical')?.attrs.href, page.canonical);
    differs('output-robots', '"robots"', meta(doc, 'robots'), page.robots);

    // language selection and alternates
    const alternates = doc.all((e) => e.tag === 'link' && e.attrs.rel === 'alternate' && e.attrs.hreflang).map((e) => `${e.attrs.hreflang} ${e.attrs.href}`).sort();
    const wanted = page.alternates.map((a) => a.join(' ')).sort();
    if (alternates.join() !== wanted.join()) report('output-alternates', where, `hreflang: ${alternates.join(', ') || 'none'}; expected: ${wanted.join(', ') || 'none'}`);
    const selection = doc.all((e) => e.tag === 'a' && e.attrs.hreflang && (!main || !doc.inside(e, main)));
    if (languages.length < 2) { if (selection.length) report('output-languages', where, 'there is a language selection, but only one language'); } else for (const k of languages) {
      const target = site.urlOf(page.variants[k] ?? k);
      if (!selection.some((e) => e.attrs.hreflang === k && absolute(e.attrs.href) === target)) report('output-languages', where, `the language selection does not lead to ${target}`);
    }

    // breadcrumb and structured data
    const data = [];
    for (const e of doc.all((x) => x.tag === 'script' && x.attrs.type === 'application/ld+json')) { try { data.push(JSON.parse(e.raw)); } catch (error) { report('output-structured-data', where, `not valid JSON: ${error.message}`); } }
    for (const type of page.data) if (!data.some((d) => d['@type'] === type)) report('output-structured-data', where, `"${type}" is missing`);
    if (page.trail) {
      const crumbs = doc.first((e) => e.tag === 'nav' && /\bbreadcrumb\b/.test(e.attrs.class ?? ''));
      const shown = crumbs ? doc.all((e) => e.tag === 'li' && doc.inside(e, crumbs)).map((e) => squash(doc.text(e))) : [];
      const names = page.trail.map((c) => c.name);
      if (shown.join('|') !== names.join('|')) (crumbs ? report : own)('output-breadcrumb', where, `the breadcrumb is "${shown.join(' › ')}", expected "${names.join(' › ')}"`);
      const list = data.find((d) => d['@type'] === 'BreadcrumbList')?.itemListElement ?? [];
      if (list.map((i) => `${i.name} ${i.item}`).join('|') !== page.trail.map((c) => `${c.name} ${c.url}`).join('|')) report('output-breadcrumb', where, 'the breadcrumb in the structured data differs');
    }

    if (page.kind === 'author') compare(where, data, 'ProfilePage', structured.ProfilePage(page, page.id));
    for (const type of ['WebPage', 'CollectionPage']) if (page.data.includes(type)) compare(where, data, type, structured.page(page));
    if (s && page.data[0] === kindOf(config.publisher)) { const { '@type': _, ...should } = publisher(l); compare(where, data, page.data[0], should); }

    // listed articles
    if (page.items) {
      const id = { author: 'output-authors', archive: 'output-archives', all: 'output-archives' }[page.kind] ?? 'output-overviews';
      const linked = new Set(doc.all((e) => e.tag === 'a' && e.attrs.href && doc.inside(e, main)).map((e) => absolute(e.attrs.href)));
      for (const p of page.items) if (!linked.has(site.urlOf(p.address))) report(id, where, `the article "${p.title}" is missing`);
      for (const p of site.livePages) if (p.article && linked.has(site.urlOf(p.address)) && !page.items.includes(p)) report(id, where, `the article "${p.title}" does not belong here`);
      for (const a of page.archives) if (!linked.has(site.urlOf(a.address))) report('output-archives', where, `the link to the archive page ${a.period} is missing`);
      for (const a of site.archives) if (linked.has(site.urlOf(a.address)) && !page.archives.includes(a)) report('output-archives', where, `the link to ${a.address} does not belong here`);
      if (page.layout?.elements && page.layout.reason !== 'normal') { // an entry in "overviews" of config/layouts.json
        const own = new Map(page.items.map((p) => [site.urlOf(p.address), p]));
        const order = [...new Set(doc.all((e) => e.tag === 'a' && e.attrs.href && doc.inside(e, main)).map((e) => absolute(e.attrs.href)).filter((href) => own.has(href)))].map((href) => own.get(href));
        if (order.length === page.items.length && order.some((p, i) => p !== page.items[i])) report('output-layout', where, `the articles must be in this order: ${page.items.map((p) => `"${p.title}"`).join(', ')}`);
        const times = doc.all((e) => e.tag === 'time' && doc.inside(e, main)).map((e) => e.attrs.datetime);
        const { elements } = page.layout;
        const wrong = (element, visible) => { const shown = page.items.filter(visible); if (elements.includes(element) ? shown.length < page.items.length : shown.length) report('output-layout', where, `the overview ${elements.includes(element) ? 'has' : 'does not have'} the element "${element}", but it is ${elements.includes(element) ? 'missing' : 'visible'}`); };
        const count = (list, value) => list.filter((v) => v === value).length;
        const dates = page.items.map((p) => p.displayPublished);
        wrong('published', (p) => (elements.includes('published') ? count(times, p.displayPublished) >= count(dates, p.displayPublished) : times.includes(p.displayPublished)));
        wrong('abstract', (p) => p.abstract && text.includes(letters(p.abstract)));
      }
    }

    // dates
    for (const e of doc.all('time')) {
      const value = e.attrs.datetime ?? '';
      if (/^\d{4}-\d\d-\d\d$/.test(value)) continue; // customized fields and values of blocks
      if (!TIME.test(value)) { report('output-dates', where, `"datetime" is not complete: ${value}`); continue; }
      const custom = [...Object.values(s?.custom ?? {}), ...(s?.md.chunks ?? []).flatMap((c) => Object.values(c.block?.values ?? {}))].includes(value);
      if (!custom && /\d[:.]\d\d\b(?!\.)/.test(doc.text(e).replace(/\d{1,2}\.\d{1,2}\.\d{2,4}/, '')) !== (config.showTime === true)) report('output-dates', where, `"${squash(doc.text(e))}" ${config.showTime ? 'must' : 'must not'} show the time`);
    }

    // images
    const images = doc.all((e) => e.tag === 'img' && doc.inside(e, main));
    images.forEach((e, i) => {
      const first = i === 0;
      if ((e.attrs.loading === 'lazy') === first) own('output-images', where, first ? 'the first image must not have loading="lazy"' : `loading="lazy" is missing: ${e.attrs.src}`);
      if (site.requirement.images !== 'output') return;
      for (const [address, width] of (e.attrs.srcset ?? '').split(/,\s+/).filter(Boolean).map((x) => x.trim().split(/\s+/))) {
        const file = toFile(new URL(address, pageUrl(f)));
        const size = file && files.has(file) && imageSize(at(file));
        if (size && `${size.width}w` !== width) report('output-images', where, `${address} is ${size.width} pixels wide, not ${width}`);
      }
    });
    const common = !(s?.leadImage || (page.kind === 'author' && site.authors[page.id]?.image)) && config.defaultImage; // the page has no image of its own
    if (s?.leadImage || common) {
      const image = meta(doc, 'og:image');
      const file = image && host(image) === host(base) && /^https?:/.test(image) ? toFile(new URL(image)) : null;
      if (!/^https?:\/\//.test(image ?? '')) report('output-og-image', where, `"og:image" must be a full address: ${image ?? 'missing'}`);
      else if (site.requirement.images !== 'url' && host(image) === host(base) && !files.has(file)) report('output-og-image', where, `the file of "og:image" does not exist: ${image}`);
      else if (common && !decodeURI(image).includes(common.replace(/\.\w+$/, ''))) report('output-og-image', where, `"og:image" must be the "defaultImage" ${common}: ${image}`);
    }
    if (!s) continue;

    // changes, article data
    const newestChange = s.changes?.[0]?.date;
    const info = s.changeInfo ?? config.changeInfo ?? 'date';
    if (s.article) {
      differs('output-changes', 'article:modified_time', meta(doc, 'article:modified_time'), newestChange);
      const article = data.find((d) => d['@type'] === 'Article');
      if (article) {
        differs('output-changes', '"dateModified"', article.dateModified, newestChange);
      }
      const byline = doc.all((e) => /\bmeta\b/.test(e.attrs.class ?? '') && doc.inside(e, main));
      if (!shows('byline', 'authorNames')) { /* not part of the layout */ } else if (!site.authorPages) { for (const id of s.authors ?? []) if (!byline.some((b) => squash(doc.text(b)).includes(site.nameOf(id)))) own('output-byline', where, `the byline does not name the author ${site.nameOf(id)}`); }
      else for (const id of s.authors ?? []) if (!doc.all((e) => e.tag === 'a' && e.attrs.href && byline.some((b) => doc.inside(e, b))).some((e) => absolute(e.attrs.href) === site.urlOf(site.authorAddress(l, id)) && squash(doc.text(e)) === site.nameOf(id))) own('output-byline', where, `the byline does not link to the author ${site.nameOf(id)}`);
    }
    const list = doc.first((e) => e.attrs.id === 'changes');
    if (Boolean(list) !== (info === 'list' && Boolean(newestChange) && shows('changes'))) own('output-changes', where, list ? 'the list of changes must not be visible' : 'the list of changes is missing');
    const times = doc.all((e) => e.tag === 'time' && doc.inside(e, main)).map((e) => e.attrs.datetime);
    if (newestChange && newestChange !== s.displayPublished && times.includes(newestChange) !== (info !== 'none' && shows('updated', ...(info === 'list' ? ['changes'] : [])))) own('output-changes', where, times.includes(newestChange) ? 'the date of a change is visible' : 'the date of the newest change is not visible');

    // text, blocks, sources, marked links, in the order of the source
    const behind = hostsOfHtml(doc).later;
    const embedded = (body, origin) => { if (site.overlays) for (const h of covered(codeIn(body).doc, site.thirdParties, site.isOwn)) if (!behind.has(h)) report('output-embeds', where, `the embed from ${h} in ${origin} is not behind an overlay`); };
    embedded(s.body, page.where);
    let position = 0;
    const cited = [...(s.sources ?? [])];
    const marked = [...s.md.links];
    const find = (chunk, id, origin, tell = report) => {
      const needle = letters(chunk);
      if (!needle) return;
      const found = text.indexOf(needle, position);
      if (found >= 0) position = found + needle.length;
      else tell(id, where, `${text.includes(needle) ? 'at a different place than in the source' : 'missing or different'}: "${squash(chunk).slice(0, 80)}" from ${origin}`);
    };
    const walk = (chunks, id, origin, values, stack) => {
      for (const c of chunks) {
        if (c.block) {
          const b = site.blockOf(l, c.block.name);
          if (!b || stack.includes(c.block.name)) continue;
          cited.push(...(b.sources ?? []));
          const shown = existsSync(site.file(`design/src/blocks/${c.block.name}.astro`)) ? note : report; // an own template decides
          if (b.show?.includes('title')) find(b.title, 'output-blocks', b.where, shown);
          if (b.show?.includes('abstract') && b.abstract) find(b.abstract, 'output-blocks', b.where, shown);
          embedded(b.body, b.where);
          const content = c.block.content !== null ? markdown(c.block.content) : b.md;
          marked.push(...content.links);
          walk(content.chunks, 'output-blocks', c.block.content !== null ? origin : b.where, b.mode === 'fields' ? { values: c.block.values, fields: b.fields ?? [] } : null, [...stack, c.block.name]);
          continue;
        }
        let chunk = c.text;
        if (values && !c.code) {
          const used = [...chunk.matchAll(/(?<!\{)\{([a-z][A-Za-z0-9]*)(\.label)?\}(?!\})/g)];
          const kind = (name) => values.fields.find((x) => x.name === name)?.type;
          if (used.some((m) => !m[2] && (values.values[m[1]] === undefined || ['date', 'datetime'].includes(kind(m[1]))))) continue;
          chunk = chunk.replace(/(?<!\{)\{([a-z][A-Za-z0-9]*)(\.label)?\}(?!\})/g, (_, name, label) => (label ? values.fields.find((x) => x.name === name)?.label : values.values[name]) ?? '');
        }
        find(chunk, id, origin);
      }
    };
    if (s.article && s.abstract && shows('abstract') && !text.includes(letters(s.abstract))) own('output-text', where, 'the abstract is missing');
    walk(s.md.chunks, 'output-text', page.where, null, []);
    if (s.article) compare(where, data, 'Article', structured.Article(page, s, cited));
    const anchors = doc.all((e) => e.tag === 'a' && doc.inside(e, main));
    if (shows('sources')) for (const c of cited) if (c?.title && (!text.includes(letters(c.title)) || (c.url && !anchors.some((e) => e.attrs.href === c.url)))) own('output-sources', where, `the source is missing: ${c.title}`);
    if (declared) {
      const differ = (element, visible) => { if (visible !== declared.includes(element)) report('output-layout', where, `the layout "${s.layout.layout}" ${visible ? 'does not have' : 'has'} the element "${element}", but it is ${visible ? 'visible' : 'missing'}`); };
      const links = (address) => anchors.some((e) => absolute(e.attrs.href ?? '') === site.urlOf(address));
      const source = letters(s.md.chunks.map((c) => c.text ?? '').join(' '));
      if (s.displayPublished && s.displayPublished !== newestChange && !cited.some((c) => c.accessed === s.displayPublished)) differ(declared.includes('byline') ? 'byline' : 'published', times.includes(s.displayPublished));
      if (s.abstract && !source.includes(letters(s.abstract))) differ('abstract', text.includes(letters(s.abstract)));
      if (s.leadImage && !s.body.includes(s.leadImage)) { const stem = s.leadImage.replace(/\.\w+$/, ''); differ('leadImage', images.some((e) => decodeURI(`${e.attrs.src} ${e.attrs.srcset ?? ''}`).includes(stem))); }
      if (declared.includes('authorNames')) for (const id of s.authors ?? []) if (!text.includes(letters(site.nameOf(id)))) differ('authorNames', false);
      if (declared.includes('authors')) for (const id of s.authors ?? []) if (!text.includes(letters(site.authors[id]?.summary?.[l] ?? ''))) differ('authors', false);
      if (declared.includes('review')) for (const id of s.reviewedBy ?? []) if (!text.includes(letters(site.nameOf(id)))) differ('review', false);
      if (s.article && declared.includes('categories') && !s.allCategories.every((c) => links(site.categoryAddress(l, c)))) differ('categories', false);
      if (declared.includes('tags') && !(s.tags ?? []).every((t) => links(site.tagAddress(l, t)))) differ('tags', false);
      if (declared.includes('hashtags') && !(s.hashtags ?? []).every((h) => doc.text(main).includes(`#${h}`))) differ('hashtags', false);
      for (const e of declared.filter((x) => x.startsWith('custom.'))) { const v = s.custom?.[e.slice(7)]; if (v !== undefined && v !== null && v !== '' && v !== false && !text.includes(letters(site.fields.page[e.slice(7)].label?.[l] ?? ''))) differ(e, false); }
    }
    for (const m of marked.filter((x) => x.rel && !x.target.includes('{'))) if (!anchors.some((e) => e.attrs.href === m.target && m.rel.split(',').every((r) => (e.attrs.rel ?? '').split(/\s+/).includes(r.trim())))) report('output-rel', where, `the link ${m.target} needs rel="${m.rel}"`);
  }

  // --- The archive of the whole website can be found ---
  for (const o of site.overviews.filter((x) => x.kind === 'all' && here(x))) {
    const outside = [...expected].some(([f, page]) => page.l === o.l && !page.address.startsWith(o.address) && docs.get(f)?.first((e) => e.tag === 'a' && e.attrs.href && URL.canParse(e.attrs.href, pageUrl(f)) && new URL(e.attrs.href, pageUrl(f)).href === site.urlOf(o.address)));
    if (!outside) note('output-archives', `${W}/${site.fileOf(o.address)}`, 'no other page leads to the archive of the whole website. Suggest an entry in the navigation or a link in the footer');
  }

  // --- Embeds behind an overlay ---
  const services = Object.values(site.thirdParties).filter((p) => p?.service && p.overlay !== false);
  let boxes = 0;
  for (const [f, doc] of docs) {
    const where = `${W}/${f}`;
    const wrong = (text) => report('output-embeds', where, text);
    const own = doc.all((e) => e.attrs['data-embed'] !== undefined);
    const language = doc.first('html')?.attrs.lang;
    const page = expected.get(f);
    boxes += own.length;
    if (own.length && config.embedOverlay === false) wrong('there is an overlay, but "embedOverlay" is false');
    for (const box of own) {
      const name = box.attrs['data-embed'];
      const inside = (test) => doc.elements.filter((e) => doc.inside(e, box) && test(e));
      const known = services.filter((p) => p.service === name);
      const template = inside((e) => e.tag === 'template')[0];
      if (!known.length) wrong(`the overlay names "${name}", which is no "service" in data/third-party.json`);
      else if (!inside((e) => e.tag === 'a').some((e) => known.some((p) => e.attrs.href === (p.privacyUrl?.[language] ?? p.privacyUrl)))) wrong(`the overlay of ${name} does not link to its "privacyUrl"`);
      if (!squash(doc.text(box, (e) => e.tag === 'template')).includes(name)) wrong(`the overlay does not name ${name}`);
      if (inside((e) => e.attrs.role === 'switch' && e.attrs['aria-checked'] === 'false').length !== 1) wrong(`the overlay of ${name} needs one switch that is off`);
      if (!template) wrong(`the overlay of ${name} has no <template> with the embed`);
      else for (const h of covered(parse(template.raw), site.thirdParties, site.isOwn)) if (site.thirdParties[h] && site.thirdParties[h].service !== name) wrong(`the overlay of ${name} contains something from ${h}`);
    }
    const always = page?.l && config.languages[page.l].embedOverviewPage && site.byName[`${page.l}/${config.languages[page.l].embedOverviewPage}`]?.address === page.address;
    const wanted = site.overlays && (own.length || always) ? 1 : 0;
    const lists = doc.all((e) => e.attrs['data-embed-overview'] !== undefined);
    const scripts = doc.all((e) => e.tag === 'script' && /(^|\/)embeds\.js$/.test(e.attrs.src ?? ''));
    if (lists.length !== wanted || scripts.length !== wanted) wrong(wanted ? 'the list of what is turned on and embeds.js must be there once' : 'there is nothing to turn on, so the list and embeds.js can go');
    else if (wanted && (lists[0].attrs['data-embed-overview'] === 'always') !== Boolean(always)) wrong(`the list of what is turned on must ${always ? 'always be visible, see "embedOverviewPage"' : 'only be visible if something is turned on'}`);
    if (scripts.some((e) => doc.first('head') && doc.inside(e, doc.first('head')))) wrong('embeds.js belongs to the end of the content, not into the <head>');
    if (config.embedOverlay === false) continue;
    const main = doc.first('main');
    const shown = { elements: doc.elements.filter((e) => ['iframe', 'embed', 'object', 'video', 'audio'].includes(e.tag) || (main && doc.inside(e, main))) };
    for (const h of hostsOfHtml(shown).sure) if (!site.isOwn(h) && site.thirdParties[h]?.overlay !== false && site.thirdParties[h]?.loading === 'always') wrong(`${h} is shown without an overlay. It needs one, or "overlay": false in data/third-party.json if the user wants none`);
  }
  if (boxes) {
    const script = site.file(config.render === 'astro' ? 'design/nocms/embeds.js' : 'design/embeds.js');
    if (!files.has('embeds.js')) report('output-embeds', `${W}/embeds.js`, 'is missing');
    else if (existsSync(script) && !readFileSync(script).equals(readFileSync(at('embeds.js')))) report('output-embeds', `${W}/embeds.js`, 'is not identical to the file in design/');
  }

  // --- Other servers ---
  const own = new Set([...outputs.map((d) => d.base), ...site.forwarded].map(host));
  const contacts = { sure: new Map(), maybe: new Map(), later: new Map() };
  for (const f of files) {
    const hosts = docs.has(f) ? hostsOfHtml(docs.get(f)) : /\.css$/i.test(f) ? hostsOfCss(readText(at(f))) : /\.m?js$/i.test(f) ? hostsOfScript(readText(at(f))) : null;
    for (const kind of ['sure', 'maybe', 'later']) for (const h of hosts?.[kind] ?? []) if (!own.has(h.replace(/^www\./, ''))) contacts[kind].set(h, [...(contacts[kind].get(h) ?? []), f]);
  }
  const places = (list) => `${list.slice(0, 3).join(', ')}${list.length > 3 ? ` and ${list.length - 3} more` : ''}`;
  for (const [h, list] of contacts.sure) {
    const loading = site.thirdParties[h]?.loading;
    if (!site.thirdParties[h]) report('output-third-party', W, `something is loaded from ${h}, which is not in data/third-party.json: ${places(list)}`);
    else if (['click', 'consent'].includes(loading)) report('output-third-party', W, `${h} is contacted at once, but only should be after ${loading === 'click' ? 'a click' : 'consent'}: ${places(list)}`);
  }
  for (const [h, list] of contacts.later) if (!site.thirdParties[h] && !contacts.sure.has(h)) report('output-third-party', W, `an embed loads something from ${h}, which is not in data/third-party.json: ${places(list)}`);
  for (const [h, list] of contacts.maybe) if (!site.thirdParties[h] && !contacts.sure.has(h)) note('output-third-party', W, `${h} appears in a script, a form or a data attribute, and is not in data/third-party.json. Find out whether it is contacted: ${places(list)}`);

  // --- Images and CSS ---
  if (site.requirement.images === 'output') for (const f of files) {
    if (!/^media\/.*\.(jpe?g|png|webp)$/i.test(f)) continue;
    const size = imageSize(at(f));
    if (size?.width > 1600) report('output-images', `${W}/${f}`, `is ${size.width} pixels wide, at most 1600 are useful`);
  } else if (!site.requirement.images) left('output-images');
  const css = site.file('design/style.css');
  if (existsSync(css) && (!files.has('style.css') || !readFileSync(css).equals(readFileSync(at('style.css'))))) report('output-css', `${W}/style.css`, 'is not identical to design/style.css');

  // --- Sitemap, feeds, robots.txt ---
  const xml = (f) => {
    if (!files.has(f)) { report('output-xml', `${W}/${f}`, 'the file is missing'); return null; }
    const text = readText(at(f));
    const problem = xmlProblem(text);
    if (problem) { report('output-xml', `${W}/${f}`, problem); return null; }
    return text;
  };
  const tag = (text, name) => { const m = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`).exec(text); return m ? decode(m[1].trim()) : undefined; };
  const changed = (p) => p.changes?.[0]?.date ?? p.displayPublished;
  const map = xml('sitemap.xml');
  if (map) {
    const latest = (items) => items.map(changed).sort(newest)[0];
    const counted = (x) => here(x) && canonical(x) === site.urlOf(x.address);
    const should = [
      ...pagesHere.filter(listed).map((p) => [site.urlOf(p.address), changed(p), p.article && p.displayPublished]),
      ...[...site.overviews, ...site.profiles].filter(counted).map((o) => [site.urlOf(o.address), latest(o.shown)]),
      ...site.archives.filter(counted).map((a) => [site.urlOf(a.address), latest(a.items), [...a.items].sort((x, y) => newest(x.displayPublished, y.displayPublished))[0].displayPublished]),
    ];
    const entries = (text, name) => new Map([...text.matchAll(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`, 'g'))].map((m) => [tag(m[1], 'loc'), tag(m[1], 'lastmod')]));
    const compareMap = (f, text, name, wanted) => {
      const is = entries(text, name);
      for (const [url, date] of wanted) {
        if (!is.has(url)) report('output-sitemap', `${W}/${f}`, `${url} is missing`);
        else if (date && is.get(url) !== date) report('output-changes', `${W}/${f}`, `<lastmod> of ${url} is ${is.get(url)}, expected ${date}`);
      }
      for (const url of is.keys()) if (!wanted.has(url)) report('output-sitemap', `${W}/${f}`, `${url} does not belong here`);
      if (is.size > 50000 || Buffer.byteLength(text) > 50 * 1024 * 1024) report('output-sitemap', `${W}/${f}`, `is too long with ${is.size} addresses. Search engines read at most 50,000 and 50 MB per file. Divide it with "sitemapSplit" by month or week`);
      else if (name === 'url' && is.size > 40000) note('output-sitemap', `${W}/${f}`, `has ${is.size} addresses, at most 50,000 are allowed. Suggest "sitemapSplit" by month or week`);
    };
    const parts = new Map();
    if (UNITS.includes(config.sitemapSplit)) {
      for (const [url, date, published] of should) { const name = `sitemap-${published ? periodOf(published, config.sitemapSplit, config.timeZone) : 'pages'}.xml`; parts.set(name, [...(parts.get(name) ?? []), [url, date]]); }
      if (!/<sitemapindex\b/.test(map)) report('output-sitemap', `${W}/sitemap.xml`, 'must name the sitemaps by month or week, see "sitemapSplit"');
      else {
        compareMap('sitemap.xml', map, 'sitemap', new Map([...parts].map(([name, list]) => [`${base}/${name}`, list.map(([, date]) => date).filter(Boolean).sort(newest)[0]])));
        for (const [name, list] of parts) { const text = xml(name); if (text) compareMap(name, text, 'url', new Map(list)); }
      }
    } else if (/<sitemapindex\b/.test(map)) report('output-sitemap', `${W}/sitemap.xml`, 'is divided, but "sitemapSplit" does not say so');
    else compareMap('sitemap.xml', map, 'url', new Map(should.map(([url, date]) => [url, date])));
    for (const f of files) if (/^sitemap-(pages|\d{4}-w?\d\d)\.xml$/.test(f) && !parts.has(f)) report('output-sitemap', `${W}/${f}`, 'does not belong to the sitemap (any more)');
  }
  for (const l of domain.languages) {
    const f = `${l}/feed.xml`;
    const feed = xml(f);
    if (!feed) continue;
    const should = [...site.articles(l)].sort((a, b) => newest(a.displayPublished, b.displayPublished) || a.title.localeCompare(b.title, l)).slice(0, astro.feedLength ?? 20);
    const is = [...feed.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]);
    if (is.map((i) => tag(i, 'link')).join() !== should.map((p) => site.urlOf(p.address)).join()) report('output-feeds', `${W}/${f}`, `must contain the ${should.length} latest articles of this language, newest first`);
    else is.forEach((item, i) => {
      const date = tag(item, 'pubDate') ?? '';
      const right = /^(\w{3}), \d{1,2} \w{3} \d{4} \d\d:\d\d:\d\d ([+-]\d{4}|GMT)$/.exec(date);
      const day = new Date(Date.parse(should[i].displayPublished.slice(0, 10))).toUTCString().slice(0, 3);
      if (!right || Date.parse(date) !== Date.parse(should[i].displayPublished) || right[1] !== day) report('output-feeds', `${W}/${f}`, `"pubDate" of "${should[i].title}" is wrong: ${date}`);
      if (tag(item, 'title') !== should[i].title || tag(item, 'guid') !== String(should[i].id)) report('output-feeds', `${W}/${f}`, `title or guid of "${should[i].title}" differs`);
    });
  }
  if (!files.has('robots.txt') || !readText(at('robots.txt')).split('\n').some((x) => x.trim() === `Sitemap: ${base}/sitemap.xml`)) report('output-robots-txt', `${W}/robots.txt`, `must name ${base}/sitemap.xml`);

  // --- Render module astro ---
  const unmarked = [...files].filter((f) => (/\.html$/.test(f) || /(^|\/)feed\.xml$/.test(f) || /^sitemap(-[\w-]+)?\.xml$/.test(f) || f === 'robots.txt') && !(f === 'robots.txt' ? /^# Made with Text-Centipede NoCMS$/m : /<!-- Made with Text-Centipede NoCMS -->/).test(readText(at(f))));
  if (unmarked.length) note('output-mark', W, `the comment "Made with Text-Centipede NoCMS" is missing in ${unmarked.length} ${unmarked.length === 1 ? 'file' : 'files'}: ${unmarked.slice(0, 5).join(', ')}${unmarked.length > 5 ? ' …' : ''}. Generate the website again`);

  if (config.render === 'astro' && domain === outputs[0]) {
    const given = path.join(site.plugin, 'render/astro/assets/design/nocms');
    const current = config.pluginVersion === JSON.parse(readText(path.join(site.plugin, '.claude-plugin/plugin.json'))).version; // otherwise the update is still to come
    const names = new Set([...listFiles(given), ...listFiles(site.file('design/nocms'))]);
    for (const n of names) { const [a, b] = [path.join(given, n), site.file('design/nocms', n)]; if (!existsSync(a) || !existsSync(b) || readText(a) !== readText(b)) (current ? report : note)('astro-core', `design/nocms/${n}`, 'differs from the plugin'); }
    if (existsSync(site.file('design/src/pages'))) report('astro-pages', 'design/src/pages', 'must not exist');
    const mode = site.requirement.images;
    if (mode && (astro.images?.mode ?? 'output') !== mode) report('astro-settings', 'design/nocms.json', `"images.mode" must be "${mode}"`);
    if (site.requirement.pages && (astro.forwardingPages ?? true) !== (site.requirement.pages === 'yes')) report('astro-settings', 'design/nocms.json', `"forwardingPages" must be ${site.requirement.pages === 'yes'}`);
    if (site.requirement.errorPage && (astro.errorPage ?? null) !== errorPage) report('astro-settings', 'design/nocms.json', `"errorPage" must be ${JSON.stringify(errorPage)}`);
  }
}
