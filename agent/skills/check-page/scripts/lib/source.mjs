// Checks of the source: data/ and config/
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { codeIn, covered, runsScript } from './embeds.mjs';
import { DEFAULT_LIMIT, archiveProblems, textsNeeded } from './periods.mjs';
import { baseOf, regionOf, undecided } from './regions.mjs';
import { imageSize, letters, listFiles, readText } from './read.mjs';

const TIME = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(Z|[+-]\d\d:\d\d)$/;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const oneOf = (list) => (v) => list.includes(v);
const flag = (v) => typeof v === 'boolean';
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function checkSource(site, { report, note, left, now: time }) {
  const { config, languages, pages, authors, categories, tags } = site;
  const S = 'data/site.json';
  const now = time + 60000;

  // --- Settings ---
  if (config.formatVersion > 1) report('format-version', S, `formatVersion ${config.formatVersion} is newer than this plugin supports`);
  if (config.formatVersion === undefined) note('format-version', S, '"formatVersion" is missing');
  for (const [key, [meaning]] of Object.entries(site.defined.site)) if (config[key] === undefined && ['name', 'baseUrl', 'render', 'store', 'backend', 'urlStyle', 'timeZone', 'defaultLanguage', 'defaultCategory', 'publisher', 'languages'].includes(key)) report('settings', S, `"${key}" is missing (${meaning})`);
  for (const key of Object.keys(config)) if (!site.defined.site[key]) report('settings', S, `there is no setting "${key}"`);
  if (/\/$/.test(config.baseUrl) || !/^https?:\/\/[^/]+/.test(config.baseUrl)) report('settings', S, '"baseUrl" must be a full address without a slash at the end');
  for (const text of site.regionProblems) report('country-versions', S, text);
  for (const group of undecided(site.settings.languages)) note('country-versions', S, `${group.join(' and ')} are versions of one language, but none is the default version. Ask the user which one it is, and set "fallback" in the others`);
  for (const l of languages) if (/^(uk|eu|un|\d+)$/.test(regionOf(l) ?? '')) note('country-versions', S, `search engines do not know the country in "${l}". ${l.endsWith('-uk') ? 'The code for the United Kingdom is "gb"' : 'They need the code of a country, or the language alone'}`);
  for (const { base, primary } of site.domains) if (site.byName[`${primary}/index.md`]?.origin) note('country-versions', S, `the start page of ${base} only shows the text of ${config.languages[primary].fallback}, so search engines list the other address. It needs an index.md of its own`);
  if (config.domains !== undefined) {
    const list = Array.isArray(config.domains) ? config.domains : [];
    if (!Array.isArray(config.domains)) report('domains', S, '"domains" must be a list');
    const bare = (url) => { try { return new URL(url).host.replace(/^www\./, ''); } catch { return url; } };
    const seenHosts = new Set([bare(config.baseUrl)]);
    const taken = new Set([site.primary]);
    for (const d of list) {
      const wrong = (text) => report('domains', S, `${d?.url ?? 'a domain without "url"'}: ${text}`);
      if (!/^https?:\/\/[^/\s]+$/.test(d?.url ?? '')) { wrong('"url" must be a full address without a path'); continue; }
      if (seenHosts.has(bare(d.url))) wrong('the domain is there twice, or is the one of "baseUrl"');
      seenHosts.add(bare(d.url));
      const known = { redirect: ['url', 'use', 'to'], website: ['url', 'use', 'languages'] }[d.use];
      if (!known) { wrong('"use" must be "redirect" or "website"'); continue; }
      for (const key of Object.keys(d)) if (!known.includes(key)) wrong(`"${key}" does not belong to "use": "${d.use}"`);
      if (d.use === 'redirect') { if (d.to !== undefined && !site.addresses.has(d.to)) wrong(`"to" leads to ${d.to}, which does not exist`); continue; }
      if (!Array.isArray(d.languages) || !d.languages.length) { wrong('"languages" is missing'); continue; }
      for (const l of d.languages) {
        if (!languages.includes(l)) wrong(`"${l}" is not one of the languages`);
        else if (taken.has(l)) wrong(l === site.primary ? `the primary language "${l}" belongs to "baseUrl"` : `the language "${l}" is there twice`);
        taken.add(l);
      }
      if (site.requirement.domains !== 'yes' && site.requirement.domains !== 'user') note('domains', S, `the backend module "${config.backend}" does not say that it can deliver ${d.url} with pages of its own`);
    }
    const possible = site.routing['other domains']?.[0] ?? '';
    if (list.some((d) => d?.use) && !/^yes/.test(possible)) note('domains', S, `with the routing module "${config.routing}", redirects between the domains need another way, such as a setting of the provider`);
  }
  for (const [kind, name, document] of [['render', config.render, 'RENDER.md'], ['store', config.store, 'STORE.md'], ['backend', config.backend, 'BACKEND.md']]) {
    if (name && !(kind === 'backend' ? site.module(kind, name, document) : existsSync(path.join(site.plugin, kind, name, document)))) report('settings', S, `there is no ${kind} module "${name}"`);
  }
  if (!['directory', 'file'].includes(config.urlStyle)) report('settings', S, '"urlStyle" must be "directory" or "file"');
  else if (site.backend.urlStyle && !site.backend.urlStyle[0].includes(`\`${config.urlStyle}\``)) report('settings', S, `the backend module does not support urlStyle "${config.urlStyle}"`);
  if (!config.routing) note('routing', S, '"routing" is missing. The setup skill brings the website up to date');
  else if (!site.module('routing', config.routing, 'ROUTING.md')) report('routing', S, `there is no routing module "${config.routing}"`);
  else if (site.requirement.delivery === 'file' && site.requirement.serverFiles === 'no') report('routing', S, `the routing module "${config.routing}" needs a file on the server, which the backend module "${config.backend}" cannot change`);
  if (!['primary', 'copy', 'redirect'].includes(site.rootPage)) report('primary-language', S, `"rootPage" cannot be "${site.rootPage}"`);
  if (site.rootPage === 'redirect') note('primary-language', S, 'there is no content at /, because "rootPage" is "redirect"');
  if (!site.byName[`${site.primary}/index.md`]?.live) report('primary-language', `data/pages/${site.primary}/index.md`, 'the start page of the primary language is missing or not published');
  if (config.routingNotices !== undefined && !['always', 'once'].includes(config.routingNotices)) report('routing-notices', S, '"routingNotices" must be "always" or "once"');
  if (config.changeInfo !== undefined && !['none', 'date', 'count', 'list'].includes(config.changeInfo)) report('change-info', S, `"changeInfo" cannot be "${config.changeInfo}"`);
  if (config.externalLinksNewTab !== undefined && !flag(config.externalLinksNewTab)) report('external-links-setting', S, '"externalLinksNewTab" must be true or false');
  for (const text of archiveProblems(config)) report('archive-settings', S, text);
  if (config.overviewLimit === undefined && !['month', 'week'].includes(config.overviewArchive)) {
    const long = [...site.overviews, ...site.profiles].filter((o) => o.shown.length > DEFAULT_LIMIT);
    if (long.length) note('archive-settings', S, `${long.length} ${long.length === 1 ? 'page lists' : 'pages list'} more than ${DEFAULT_LIMIT} articles, such as ${long[0].address}. Ask the user once: archive pages, only the newest ones, or all ("overviewLimit": "all")`);
  }
  if (config.embedOverlay !== undefined && !flag(config.embedOverlay)) report('embed-overlay', S, '"embedOverlay" must be true or false');
  if (config.authorPages !== undefined && !flag(config.authorPages)) report('author-pages-setting', S, '"authorPages" must be true or false');
  const version = JSON.parse(readText(path.join(site.plugin, '.claude-plugin/plugin.json'))).version;
  if (config.pluginVersion !== version) note('plugin-version', S, `the website was brought in line with version ${config.pluginVersion ?? '(none)'}, the plugin is ${version}. The setup skill brings it up to date`);
  let zone = true;
  try { new Intl.DateTimeFormat('en', { timeZone: config.timeZone }); } catch { zone = false; }
  if (!zone || !config.timeZone) { zone = false; report('time-zone', S, `"timeZone" is not a valid name: ${config.timeZone}`); }
  if (config.showTime !== undefined && !flag(config.showTime)) report('time-zone', S, '"showTime" must be true or false');
  const showValues = (v, where, field) => {
    const list = Array.isArray(v) ? v : typeof v === 'string' ? v.split(',').map((x) => x.trim()) : [v];
    const bad = list.filter((x) => !['title', 'description', 'credit', ...(list.length === 1 ? ['all', 'none'] : [])].includes(x));
    if (bad.length) report('image-info', where, `${field} contains "${bad.join(', ')}"`);
  };
  if (config.imageInfo !== undefined) showValues(config.imageInfo, S, '"imageInfo"');
  const largeImage = (name, where, what) => {
    const size = imageSize(site.file('data/media', name));
    if (!size) report('lead-image', where, `${what} must be a JPEG, PNG or WebP file: ${name}`);
    else if (size.width < 1200 || size.height < 800) report('lead-image', where, `${what} has ${size.width} × ${size.height} pixels, needed are 1200 × 800: ${name}`);
  };
  if (config.defaultImage !== undefined) {
    if (!site.mediaFiles.includes(config.defaultImage)) report('links', S, `the image of "defaultImage" does not exist: ${config.defaultImage}`);
    else {
      largeImage(config.defaultImage, S, '"defaultImage"');
      if (!site.media[config.defaultImage]) report('image-metadata', S, `the image ${config.defaultImage} has no metadata file`);
      else for (const l of site.languages) if (typeof site.media[config.defaultImage].alt?.[l] !== 'string') report('image-metadata', `data/media/${config.defaultImage}.json`, `"alt" in the language ${l} is missing, used as "defaultImage"`);
    }
  }

  const stringsFile = ['assets/strings.json', 'assets/design/nocms/strings.json'].map((f) => path.join(site.plugin, 'render', config.render ?? '?', f)).find(existsSync);
  const strings = textsNeeded(stringsFile ? Object.keys(JSON.parse(readText(stringsFile))) : [], config, site.overlays);
  for (const [l, language] of Object.entries(config.languages)) {
    if (!site.byName[`${l}/index.md`]) report('language-complete', `data/pages/${l}/`, 'index.md is missing');
    for (const key of ['label', 'description', 'navigation', 'tagPath', 'authorPath', 'strings']) if (language[key] === undefined) report('settings', S, `"${key}" of the language ${l} is missing`);
    const missing = strings.filter((k) => typeof language.strings?.[k] !== 'string');
    if (missing.length) report('language-complete', S, `texts missing in "strings" of ${l}: ${missing.join(', ')}`);
    for (const entry of language.navigation ?? []) {
      const ok = entry.page ? site.byName[`${l}/${entry.page}`]?.live : entry.category ? site.addresses.has(site.categoryAddress(l, entry.category)) : entry.tag ? site.addresses.has(site.tagAddress(l, entry.tag)) : entry.archive ? site.addresses.has(site.archiveAddress(l)) : entry.author && site.addresses.has(site.authorAddress(l, entry.author));
      if (!ok) report('navigation', S, `the entry "${entry.label}" (${l}) leads to nothing that is published`);
    }
    if (language.archivePath && !SLUG.test(language.archivePath)) report('address-characters', S, `"archivePath" of ${l}: ${language.archivePath}`);
    for (const key of ['tagPath', 'authorPath']) {
      if (language[key] && !SLUG.test(language[key])) report('address-characters', S, `"${key}" of ${l}: ${language[key]}`);
      const reserved = `${l}/${language[key]}`;
      if (site.addresses.has(reserved)) report('address-unique', site.addresses.get(reserved), `uses the address ${reserved}, which belongs to "${key}"`);
    }
    if (language.embedOverviewPage && !site.byName[`${l}/${language.embedOverviewPage}`]?.live) report('embed-overlay', S, `"embedOverviewPage" of ${l} is not a published page: ${language.embedOverviewPage}`);
    if (language.aboutPage && !site.byName[`${l}/${language.aboutPage}`]?.live) report('publisher', S, `"aboutPage" of ${l} is not a published page: ${language.aboutPage}`);
  }

  // --- Categories and tags ---
  for (const [where, list] of [['data/categories.json', categories], ['data/tags.json', tags]]) {
    for (const [id, entry] of Object.entries(list)) {
      for (const l of languages) {
        for (const key of ['label', 'slug']) if (!entry[key]?.[l]) report('category-texts', where, `"${id}" has no ${key} in the language ${l}`);
        if (entry.slug?.[l] && !SLUG.test(entry.slug[l])) report('address-characters', where, `the slug "${entry.slug[l]}" of "${id}"`);
      }
    }
  }
  if (config.defaultCategory && !categories[config.defaultCategory]) report('primary-category', S, `"defaultCategory" does not exist: ${config.defaultCategory}`);

  // --- Pages and blocks ---
  const templateFor = (name) => [`design/templates/${name}.html`, `design/src/templates/${name}.astro`].some((x) => existsSync(site.file(x)));
  const LAYOUTS = 'config/layouts.json';
  for (const text of site.layoutProblems) report('layouts', LAYOUTS, text);
  if (site.layouts && !site.layoutProblems.length) {
    for (const [name, layout] of Object.entries(site.layouts.layouts)) {
      if (!templateFor(name)) report('templates', LAYOUTS, `there is no template for the layout "${name}" in design/`);
      const users = pages.filter((p) => p.layout.layout === name);
      if (!users.length) note('layouts', LAYOUTS, `no page has the layout "${name}"`);
      const without = [['author', ['byline', 'authorNames', 'authors']], ['date', ['byline', 'published']]].filter(([, any]) => !any.some((e) => layout.elements.includes(e))).map(([what]) => what);
      if (without.length && users.some((p) => p.article && p.live)) note('layouts', LAYOUTS, `articles with the layout "${name}" do not show their ${without.join(' and ')}, but search engines get this as data. Ask whether they should be of the type "page"`);
    }
    for (const p of pages) if (p.layout.problem) (p.live ? report : note)('layout-choice', p.where, `${p.layout.problem}. Ask the user which layout is meant`);
  }
  for (const p of site.borrowed) if (p.layout?.problem) report('layout-choice', p.where, `shown in ${p.l}: ${p.layout.problem}. Ask the user which layout is meant`);
  for (const o of site.overviews) if (o.layout?.problem) report('layout-choice', LAYOUTS, `overview of the ${o.kind} "${o.id}" (${o.l}): ${o.layout.problem}. Ask the user which one is meant`);
  const ids = new Map();
  const blocks = Object.values(site.blocks);
  const format = zone && new Intl.DateTimeFormat('en', { timeZone: config.timeZone, timeZoneName: 'longOffset' });
  const offsetAt = (date) => { const n = format.formatToParts(date).find((p) => p.type === 'timeZoneName').value.replace('GMT', ''); return n || '+00:00'; };
  const checkTime = (value, where, field) => {
    if (!TIME.test(String(value)) || Number.isNaN(Date.parse(value))) { report('times', where, `"${field}" is not a point in time with an offset: ${value}`); return false; }
    if (zone) { const offset = /(Z|[+-]\d\d:\d\d)$/.exec(value)[1].replace('Z', '+00:00'); const right = offsetAt(new Date(value)); if (offset !== right) report('times', where, `the offset in "${field}" is ${offset}, in ${config.timeZone} it was ${right} at that time`); }
    return true;
  };
  // other servers
  const T = 'data/third-party.json';
  for (const [host, e] of Object.entries(site.thirdParties)) {
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host)) report('third-party', T, `"${host}" is not the name of a server`);
    for (const [k, [required]] of Object.entries(site.defined.thirdParty)) if (required === 'yes' && !e?.[k]) report('third-party', T, `${host}: "${k}" is missing`);
    for (const k of Object.keys(e ?? {})) if (!site.defined.thirdParty[k]) report('third-party', T, `${host}: there is no field "${k}"`);
    if (e?.checked) checkTime(e.checked, T, 'checked');
    if (e?.overlay !== undefined && !flag(e.overlay)) report('third-party', T, `${host}: "overlay" must be true or false`);
    if (e?.privacyUrl !== undefined) for (const l of site.languages) { const url = typeof e.privacyUrl === 'string' ? e.privacyUrl : e.privacyUrl?.[l]; if (!/^https?:\/\/[^/]+/.test(url ?? '')) { report('third-party', T, `${host}: "privacyUrl" is not a full address${typeof e.privacyUrl === 'string' ? '' : ` in the language ${l}`}`); if (typeof e.privacyUrl === 'string') break; } }
    if (e?.loading && !['always', 'click', 'consent'].includes(e.loading)) report('third-party', T, `${host}: "loading" cannot be "${e.loading}"`);
    for (const [k, what] of [['privacyPolicy', 'the privacy policy'], ['consentTool', 'the consent tool']]) if (e?.[k] === 'open') note('third-party', T, `${host}: ${what} is still open`); else if (e?.[k] && !['done', 'not-needed'].includes(e[k])) report('third-party', T, `${host}: "${k}" cannot be "${e[k]}"`);
  }
  // planned changes to public pages
  for (const p of site.planned) {
    const { where, meta } = p;
    const current = pages.find((x) => x.name === p.name);
    if (!current?.live) { report('planned', where, `there is no published page ${current?.where ?? `data/pages/${p.name}`}`); continue; }
    if (meta.status !== 'unpublished') report('planned', where, '"status" must be "unpublished"');
    for (const key of ['publishAt', 'basedOn']) if (meta[key] === undefined || meta[key] === null) report('planned', where, `"${key}" is missing`); else checkTime(meta[key], where, key);
    if (meta.basedOn && meta.basedOn !== current.meta.lastModified) report('planned', where, `the public version was changed at ${current.meta.lastModified}, but this one is based on that of ${meta.basedOn}`);
    for (const key of ['id', 'type', 'slug', 'primaryCategory', 'variantGroup', 'synchronized', 'firstPublished', 'displayPublished']) if (meta[key] !== current.meta[key]) report('planned', where, `"${key}" differs from the public version`);
    if (current.synchronized && current.variantGroup) for (const x of pages.filter((o) => o !== current && o.live && o.variantGroup === current.variantGroup)) if (site.planned.find((o) => o.name === x.name)?.meta.publishAt !== meta.publishAt) report('planned', where, `${x.where} is synchronized, but has no change planned for the same time`);
    if (Date.parse(meta.publishAt) <= time) note('publish-due', where, `should have been published at ${meta.publishAt}`);
  }
  for (const p of [...pages, ...blocks]) {
    const isBlock = p.type === 'block';
    const { where, meta } = p;
    if (where.startsWith('data/pages/') && !p.inLanguage) report('language-directories', where, `"${p.l}" is not a language of this website`);
    if (where.startsWith('data/blocks/') !== isBlock || !['article', 'page', 'block'].includes(p.type)) report('values', where, `"type" cannot be "${p.type}" here`);
    // fields
    const empty = (k) => meta[k] === undefined || meta[k] === null || meta[k] === '';
    const defined = isBlock ? site.defined.block : site.defined.page;
    for (const key of Object.keys(meta)) {
      const rule = defined[key];
      if (!rule) report(isBlock ? 'block-fields' : 'fields', where, `there is no field "${key}"${isBlock ? ' for blocks' : ''}. Own fields belong under "custom"`);
      else if (!isBlock && rule[p.article ? 0 : 1] === '–') report('fields', where, `"${key}" is not allowed in this type of content`);
      else if (empty(key)) report(isBlock ? 'block-fields' : 'fields', where, `"${key}" has no value`);
    }
    for (const [key, rule] of Object.entries(defined)) {
      const word = isBlock ? rule[0] : rule[p.article ? 0 : 1];
      const needed = isBlock ? word === 'yes' || ['status', 'lastModified'].includes(key) || (['firstPublished', 'displayPublished'].includes(key) && p.live) || (key === 'fields' && p.mode === 'fields')
        : word === 'required' || (word === 'if published' && p.live) || (key === 'reviewedAt' && meta.reviewedBy);
      if (needed && empty(key)) report(isBlock ? 'block-fields' : 'fields', where, `"${key}" is missing`);
    }
    // id
    if (p.id !== undefined) {
      if (!/^\d{8}-\d+$/.test(String(p.id))) report('ids', where, `the id has the wrong format: ${p.id}`);
      if (ids.has(p.id)) report('ids', where, `the id ${p.id} is also used by ${ids.get(p.id)}`); else ids.set(p.id, where);
    }
    // values
    const values = { status: oneOf(['published', 'unpublished']), robotsIndex: oneOf(['index', 'noindex']), robotsFollow: oneOf(['follow', 'nofollow']), canonical: (v) => /^https?:\/\/[^/]+/.test(v), synchronized: flag, template: (v) => SLUG.test(v) };
    for (const [key, ok] of Object.entries(values)) if (!empty(key) && !ok(meta[key])) report('values', where, `"${key}" cannot be "${meta[key]}"`);
    if (!empty('version') && typeof meta.version !== 'string') report('values', where, '"version" must be in quotation marks');
    if (meta.changeInfo !== undefined && !['none', 'date', 'count', ...(isBlock ? [] : ['list'])].includes(meta.changeInfo)) report('change-info', where, `"changeInfo" cannot be "${meta.changeInfo}"`);
    for (const key of ['authors', 'reviewedBy', 'categories', 'tags', 'hashtags', 'blocksDeclined', 'blockCategories', 'show', 'sources', 'changes']) if (!empty(key) && !Array.isArray(meta[key])) { report('values', where, `"${key}" must be a list`); p[key] = undefined; }
    if (p.notShownIn !== undefined && (!Array.isArray(p.notShownIn) || !p.notShownIn.length || p.notShownIn.some((l) => !config.languages[l] || config.languages[l].fallback !== p.l))) report('country-versions', where, `"notShownIn" must be a list of country versions with the "fallback" ${p.l}`);
    // references
    for (const id of [...(p.authors ?? []), ...(p.reviewedBy ?? [])]) if (!authors[id]) report('references', where, `there is no author "${id}"`);
    for (const id of p.allCategories ?? []) if (!categories[id]) report('references', where, `there is no category "${id}"`);
    for (const id of p.tags ?? []) if (!tags[id]) report('references', where, `there is no tag "${id}"`);
    if (p.article && p.categories?.includes(p.primaryCategory)) report('primary-category', where, `"categories" repeats the primary category ${p.primaryCategory}`);
    if (meta.leadImage && !site.mediaFiles.includes(meta.leadImage)) report('links', where, `the lead image does not exist: ${meta.leadImage}`);
    // times
    const good = {};
    for (const key of ['lastModified', 'firstPublished', 'displayPublished', 'reviewedAt', 'recheckFrom']) if (!empty(key)) good[key] = checkTime(meta[key], where, key) ? Date.parse(meta[key]) : undefined;
    const changes = (p.changes ?? []).map((c) => ({ ...c, t: c?.date && checkTime(c.date, where, 'date in changes') ? Date.parse(c.date) : undefined }));
    if (good.firstPublished > good.lastModified) report('time-order', where, '"firstPublished" is after "lastModified"');
    for (const c of changes) if (good.displayPublished > c.t) report('time-order', where, `the change of ${c.date} is before "displayPublished"`);
    for (const [key, t] of [...Object.entries(good), ...changes.map((c) => ['date in changes', c.t])]) if (t > now && !['recheckFrom', 'reviewedAt'].includes(key)) report('time-order', where, `"${key}" is in the future`);
    // planned publication
    if (!isBlock && !empty('publishAt')) {
      if (p.live) report('publish-at', where, '"publishAt" belongs only to unpublished content');
      if (checkTime(meta.publishAt, where, 'publishAt') && !p.live && Date.parse(meta.publishAt) <= time) note('publish-due', where, `should have been published at ${meta.publishAt}`);
    }
    if (!isBlock && meta.basedOn !== undefined) report('planned', where, '"basedOn" belongs only to files in data/planned/');
    // changes
    changes.forEach((c, i) => {
      if (!c.date || !['update', 'correction'].includes(c.type) || !c.note) report('changes', where, `entry ${i + 1} needs "date", "type" (update or correction) and "note"`);
      for (const k of Object.keys(c)) if (!['date', 'type', 'version', 'note', 't'].includes(k)) report('changes', where, `there is no field "${k}" in changes`);
      if (i && c.t > changes[i - 1].t) report('changes', where, 'the newest entry must be first');
    });
    const newestVersion = changes.find((c) => c.version !== undefined)?.version;
    if (newestVersion !== undefined && newestVersion !== p.version) report('changes', where, `the version is ${p.version}, but the newest one in "changes" is ${newestVersion}`);
    // sources
    const seen = new Set();
    (p.sources ?? []).forEach((s, i) => {
      if (!s?.title || !(s.url || s.publisher)) report('sources', where, `source ${i + 1} needs a "title" and a "url" or "publisher"`);
      for (const k of Object.keys(s ?? {})) if (!['title', 'url', 'author', 'publisher', 'year', 'accessed'].includes(k)) report('sources', where, `there is no field "${k}" in sources`);
      const key = s?.url ?? s?.title;
      if (seen.has(key)) report('sources', where, `the source appears twice: ${key}`);
      seen.add(key);
      if (s?.accessed && checkTime(s.accessed, where, 'accessed') && Date.parse(s.accessed) > now) report('sources', where, `"accessed" is in the future: ${s.title}`);
    });
    // recheck
    if (!empty('recheck')) {
      const period = /^P(?=\d)(\d+Y)?(\d+M)?(\d+W)?(\d+D)?$/.test(meta.recheck);
      if (!period && !TIME.test(meta.recheck)) report('recheck', where, `"recheck" is neither a point in time nor a period: ${meta.recheck}`);
      else if (!period) checkTime(meta.recheck, where, 'recheck');
      if (period && meta.firstPublished && empty('recheckFrom')) report('recheck', where, '"recheckFrom" is missing');
      if (!empty('recheckFrom') && (!period || !meta.firstPublished)) report('recheck', where, '"recheckFrom" belongs only to a period on content that was published before');
      if (good.recheckFrom > now) report('recheck', where, '"recheckFrom" is in the future');
    } else if (!empty('recheckFrom')) report('recheck', where, '"recheckFrom" without "recheck"');
    // code in the text
    const code = codeIn(p.body);
    const confirmed = { kinds: new Set(), hosts: new Set() };
    if (meta.embeds !== undefined && !Array.isArray(meta.embeds)) report('embeds', where, '"embeds" must be a list');
    else (meta.embeds ?? []).forEach((e, i) => {
      for (const [k, [required]] of Object.entries(site.defined.embeds)) if (required === 'yes' && !e?.[k]) report('embeds', where, `entry ${i + 1} of "embeds" has no "${k}"`);
      for (const k of Object.keys(e ?? {})) if (!site.defined.embeds[k]) report('embeds', where, `there is no field "${k}" in "embeds"`);
      if (e?.confirmed && checkTime(e.confirmed, where, 'confirmed') && Date.parse(e.confirmed) > now) report('embeds', where, '"confirmed" is in the future');
      for (const k of [e?.kinds ?? []].flat()) if (['html', 'css', 'script'].includes(k)) confirmed.kinds.add(k); else report('embeds', where, `"kinds" cannot be "${k}"`);
      for (const h of [e?.hosts ?? []].flat()) { confirmed.hosts.add(h); if (!site.thirdParties[h]) report('third-party', where, `${h} is not in data/third-party.json`); }
    });
    for (const k of code.kinds) if (!confirmed.kinds.has(k)) report('embeds', where, `the text contains ${{ html: 'HTML', css: 'CSS', script: 'a script' }[k]} that is not confirmed. Ask the user, and take it out without a yes`);
    for (const h of code.hosts) if (!confirmed.hosts.has(h)) report('embeds', where, `code in the text contacts ${h}, which is not confirmed`);
    if (config.embedOverlay !== false) for (const h of covered(code.doc, site.thirdParties, site.isOwn)) {
      const party = site.thirdParties[h];
      if (!party) continue; // reported above
      const lacks = ['service', 'privacyUrl'].filter((k) => !party[k]);
      if (lacks.length) report('embed-overlay', where, `${h} gets an overlay, for which data/third-party.json has no ${lacks.map((k) => `"${k}"`).join(' and ')}. Ask the user, also whether it needs none`);
      else if (party.loading !== 'click') report('embed-overlay', where, `${h} gets an overlay, so its "loading" must be "click", not "${party.loading}"`);
    }
    if (meta.embeds?.length && !code.kinds.size) note('embeds', where, 'the text contains no code any more, so "embeds" can go');
    for (const x of p.md.links) if (runsScript(x.target)) report('embeds', where, `a link runs a script: ${x.target.slice(0, 60)}`);
    // reviews
    if (empty('reviewedBy') !== empty('reviewedAt')) report('reviews', where, '"reviewedBy" and "reviewedAt" belong together');
    for (const id of p.reviewedBy ?? []) if (p.authors?.includes(id)) report('reviews', where, `${id} reviews their own content`);
    if (good.reviewedAt > now) report('reviews', where, '"reviewedAt" is in the future');
    // images and links of the text
    if (meta.leadImageShow !== undefined) showValues(meta.leadImageShow, where, '"leadImageShow"');
    const use = (name) => { const image = site.media[name]; if (!image) { report('image-metadata', where, `the image ${name} has no metadata file`); return; } for (const k of ['alt', 'title', 'description']) if ((k === 'alt' || image[k]) && typeof image[k]?.[p.l] !== 'string') report('image-metadata', `data/media/${name}.json`, `"${k}" in the language ${p.l} is missing, used in ${where}`); };
    if (meta.leadImage && site.mediaFiles.includes(meta.leadImage)) use(meta.leadImage);
    if (!isBlock && meta.leadImage && site.mediaFiles.includes(meta.leadImage)) largeImage(meta.leadImage, where, 'the lead image');
    if (p.article && p.live && !meta.leadImage && !config.defaultImage) note('lead-image', where, 'the article has no lead image');
    const resolve = (target) => path.posix.normalize(path.posix.join(path.posix.dirname(where), safeDecode(target)));
    for (const image of p.md.images) {
      const target = resolve(image.target);
      if (!target.startsWith('data/media/') || !site.mediaFiles.includes(target.slice(11))) report('links', where, `the image does not exist: ${image.target}`);
      else use(target.slice(11));
      if (image.show !== undefined) showValues(image.show, where, `{show=${image.show}}`);
    }
    for (const e of code.doc.elements) { const name = e.attrs['data-preview-image']; if (!name || name.startsWith('{')) continue; if (site.mediaFiles.includes(name)) use(name); else report('links', where, `the image of the preview does not exist: ${name}`); }
    for (const link of p.md.links) {
      if (link.rel !== undefined && link.rel.split(',').some((r) => !['sponsored', 'nofollow', 'ugc'].includes(r.trim()))) report('link-rel', where, `{rel=${link.rel}}`);
      const target = link.target.split('#')[0];
      const special = /^(category|tag|author|archive):(.+)$/.exec(target);
      if (special) {
        const [, kind, id] = special;
        const known = { category: categories, tag: tags, author: authors, archive: { all: true } }[kind][id];
        if (!known) report(kind === 'author' ? 'author-references' : 'links', where, `there is no ${kind} "${id}"`);
        else if (!site.addresses.has({ category: site.categoryAddress, tag: site.tagAddress, author: site.authorAddress, archive: site.archiveAddress }[kind](p.l, id))) report('links', where, `${target} has no page in the language ${p.l}`);
      } else if (target && !/^([a-z][a-z0-9+.-]*:|\/)/i.test(target) && !target.startsWith('{')) {
        const to = resolve(target);
        if (to.endsWith('.md')) {
          const page = site.byName[to.replace('data/pages/', '')];
          if (!page) report('links', where, `the link leads to nothing: ${link.target}`);
          else if (p.live && !page.live) report('links-unpublished', where, `links to unpublished content: ${link.target}`);
        } else if (!(to.startsWith('data/media/') && site.mediaFiles.includes(to.slice(11)))) report('links', where, `the link leads to nothing: ${link.target}`);
      }
    }
    // template
    if (meta.template && !site.layouts && !templateFor(meta.template)) report('templates', where, `there is no template "${meta.template}" in design/`);
    if (!isBlock) {
      const parts = p.name.slice(0, -3).split('/').slice(1);
      if (parts.some((x) => !SLUG.test(x))) report('address-characters', where, 'file names consist of lower-case letters, digits and hyphens');
      if (p.article && p.slug && !SLUG.test(p.slug)) report('address-characters', where, `the slug "${p.slug}"`);
    }
  }
  for (const l of languages) for (const key of ['title', 'seoTitle', 'seoDescription']) {
    const seen = new Map();
    for (const p of site.livePages.filter((x) => x.l === l && x[key])) { if (seen.has(p[key])) report('duplicate-titles', p.where, `the same "${key}" as in ${seen.get(p[key])}`); else seen.set(p[key], p.where); }
  }

  // --- Images ---
  for (const name of site.mediaFiles) {
    const where = `data/media/${name}.json`;
    const image = site.media[name];
    if (!image) { report('image-metadata', `data/media/${name}`, 'the metadata file is missing'); continue; }
    for (const [key, [needed]] of Object.entries(site.defined.media)) if (needed === 'yes' && image[key] === undefined) report('image-metadata', where, `"${key}" is missing`);
    for (const key of Object.keys(image)) if (!site.defined.media[key] && key !== 'custom') report('image-metadata', where, `there is no field "${key}"`);
    const size = /\.(jpe?g|png|webp)$/i.test(name) && imageSize(site.file('data/media', name));
    if (size && (size.width !== image.width || size.height !== image.height)) report('image-metadata', where, `the image has ${size.width} × ${size.height} pixels, not ${image.width} × ${image.height}`);
  }
  for (const name of Object.keys(site.media)) if (!site.mediaFiles.includes(name)) report('image-metadata', `data/media/${name}.json`, 'the image is missing');

  // --- Language variants ---
  const groups = {};
  for (const p of pages) { if (p.variantGroup) (groups[p.variantGroup] ??= []).push(p); if ((p.variantGroup === undefined) !== (p.synchronized === undefined)) report('variant-synchronized', p.where, '"variantGroup" and "synchronized" belong together'); }
  for (const [group, list] of Object.entries(groups)) {
    if (list.length < 2) report('variant-groups', list[0].where, `the variant group ${group} has only this page`);
    if (new Set(list.map((p) => p.l)).size < list.length) report('variant-groups', list[0].where, `the variant group ${group} has several pages in one language`);
    if (new Set(list.map((p) => p.synchronized)).size > 1) report('variant-synchronized', list[0].where, `"synchronized" differs within the group ${group}`);
    if (!list.every((p) => p.synchronized === true)) continue;
    const [first, ...others] = list;
    const without = (p) => p.meta.blocksDeclined?.filter((n) => !blocks.some((b) => b.block === n && b.perLanguage));
    for (const o of others) {
      for (const key of site.sameValue) { const [a, b] = key === 'blocksDeclined' ? [without(first), without(o)] : [first.meta[key], o.meta[key]]; if (!same(a, b)) report('variant-values', o.where, `"${key}" differs from ${first.where}`); }
      const change = (p) => (p.changes ?? []).map(({ date, type, version: v }) => ({ date, type, v }));
      if (!same(change(first), change(o))) report('variant-values', o.where, `"changes" differs from ${first.where}`);
      const used = (p) => p.md.chunks.filter((c) => c.block && !site.blockOf(p.l, c.block.name)?.perLanguage).map((c) => c.block.name);
      if (!same(used(first), used(o))) report('block-synchronized-pages', o.where, `the blocks differ from ${first.where}: ${used(o).join(', ') || 'none'} / ${used(first).join(', ') || 'none'}`);
    }
  }

  // --- Redirects ---
  const from = new Set();
  const R = 'data/redirects.json';
  const weak = {};
  for (const rule of Array.isArray(site.redirects) ? site.redirects : []) {
    const status = rule.status ?? 301;
    if (![301, 302, 307, 308, 410].includes(status)) report('redirect-status', R, `${rule.from}: the status cannot be ${rule.status}`);
    if ((status === 410) === (rule.to !== undefined)) report('redirect-status', R, `${rule.from}: ${status === 410 ? 'with 410 there is no "to"' : '"to" is missing'}`);
    if (from.has(rule.from)) report('redirects', R, `${rule.from} appears twice`);
    from.add(rule.from);
    if (site.addresses.has(rule.from)) report('redirects', R, `${rule.from} is in use by ${site.addresses.get(rule.from)}`);
    if (rule.to !== undefined && !site.addresses.has(rule.to)) report('redirects', R, `${rule.from} leads to ${rule.to}, which does not exist`);
    const [possible, instead] = site.routing[String(status)] ?? [];
    const setting = /^yes, with `(\w+)/.exec(possible ?? '')?.[1];
    if (possible && (!/^`?yes/.test(possible) || (setting && !config.routingSettings?.[setting]))) (weak[`${status}: ${possible}. ${instead ?? ''}`] ??= []).push(rule.from);
  }
  if (config.routingNotices !== 'once') for (const [text, list] of Object.entries(weak)) note('redirect-notices', R, `${text} (${list.length} ${list.length === 1 ? 'rule' : 'rules'}: ${list.slice(0, 5).join(', ')}${list.length > 5 ? ' …' : ''})`);

  // --- Authors and publisher ---
  const slugs = new Map();
  for (const [id, a] of Object.entries(authors)) {
    const where = `data/authors/${id}.json`;
    if (!SLUG.test(id)) report('address-characters', where, 'file names consist of lower-case letters, digits and hyphens');
    for (const [key, [needed]] of Object.entries(site.defined.author)) if (needed === 'yes' && !a[key]) report('author-fields', where, `"${key}" is missing`);
    for (const key of Object.keys(a)) if (!site.defined.author[key]) report('author-fields', where, `there is no field "${key}"`);
    if (a.type && !['person', 'organization'].includes(a.type)) report('author-fields', where, `"type" cannot be "${a.type}"`);
    if (slugs.has(a.slug)) report('author-fields', where, `the slug is also used by ${slugs.get(a.slug)}`); slugs.set(a.slug, id);
    if (a.slug && !SLUG.test(a.slug)) report('address-characters', where, `the slug "${a.slug}"`);
    if (/^(Dr|Prof|Dipl|Mag|Ing)\b/.test(a.name ?? '')) report('author-fields', where, '"name" contains a title. It belongs into "honorificPrefix"');
    if (a.image) { if (!site.mediaFiles.includes(a.image)) report('author-references', where, `the image does not exist: ${a.image}`); }
    for (const l of new Set(site.profiles.filter((p) => p.id === id).map((p) => p.l))) {
      const texts = { summary: a.summary, jobTitle: a.jobTitle, bio: a.bio, experience: a.experience };
      (a.expertise ?? []).forEach((e, i) => { texts[`label of expertise ${i + 1}`] = e.label; });
      (a.credentials ?? []).forEach((c, i) => { texts[`name of credential ${i + 1}`] = c.name; });
      for (const [key, value] of Object.entries(texts)) if (value !== undefined && !value?.[l]) report('author-texts', where, `"${key}" in the language ${l} is missing`);
      if (a.image && site.media[a.image] && typeof site.media[a.image].alt?.[l] !== 'string') report('image-metadata', `data/media/${a.image}.json`, `"alt" in the language ${l} is missing, used in ${where}`);
    }
    for (const e of a.expertise ?? []) if (e.category && !categories[e.category]) report('author-references', where, `there is no category "${e.category}"`);
  }
  const pub = config.publisher ?? {};
  if (!['organization', 'person'].includes(pub.type) || !pub.name) report('publisher', S, '"publisher" needs a "type" (organization or person) and a "name"');
  if (pub.logo && !site.mediaFiles.includes(pub.logo)) report('publisher', S, `the logo does not exist: ${pub.logo}`);

  // --- Blocks ---
  const byBlock = {};
  for (const b of blocks) {
    const { where } = b;
    (byBlock[b.block] ??= []).push(b);
    const values = { mode: ['fixed', 'fields', 'generated'], use: ['always', 'suggest', 'manual'], placement: ['start', 'end', 'free'] };
    for (const [key, list] of Object.entries(values)) if (b[key] !== undefined && !list.includes(b[key])) report('block-fields', where, `"${key}" cannot be "${b[key]}"`);
    for (const s of b.show ?? []) if (!['title', 'abstract', 'byline'].includes(s)) report('block-fields', where, `"show" cannot contain "${s}"`);
    if (b.show?.includes('byline') && !b.authors) report('block-fields', where, '"byline" needs "authors"');
    for (const id of b.blockCategories ?? []) if (!site.blockCategories[id]) report('block-categories', where, `there is no block category "${id}"`);
    const known = new Set((b.fields ?? []).map((f) => f.name));
    for (const f of b.fields ?? []) if (!/^[a-z][A-Za-z0-9]*$/.test(f.name ?? '') || !f.label || !['text', 'number', 'date', 'datetime', 'url'].includes(f.type)) report('block-fields', where, `the field "${f.name}" needs a name, a label and a known type`);
    if (b.mode === 'fields') for (const m of b.body.matchAll(/(?<!\{)\{([a-z][A-Za-z0-9]*)(\.label)?\}(?!\})/g)) if (!known.has(m[1])) report('block-values', where, `the placeholder ${m[0]} is not defined in "fields"`);
  }
  for (const [id, entry] of Object.entries(site.blockCategories)) for (const l of languages) if (!entry.label?.[l]) report('block-categories', 'data/block-categories.json', `"${id}" has no label in the language ${l}`);
  for (const [name, list] of Object.entries(byBlock)) {
    if (list.some((b) => (b.synchronized === undefined) !== (list.length < 2)) || new Set(list.map((b) => b.synchronized)).size > 1) report('block-synchronized', list[0].where, list.length < 2 ? '"synchronized" is only for blocks in several languages' : '"synchronized" is missing or differs between the languages');
    if (list.length > 1 && list.every((b) => b.synchronized === true)) for (const o of list.slice(1)) {
      for (const key of [...site.sameValue, 'mode', 'use', 'perLanguage', 'placement', 'show', 'blockCategories']) if (!same(list[0].meta[key], o.meta[key])) report('block-synchronized', o.where, `"${key}" differs from ${list[0].where}`);
      const shape = (b) => (b.fields ?? []).map(({ name: n, type, required }) => ({ n, type, required }));
      if (!same(shape(list[0]), shape(o))) report('block-synchronized', o.where, `"fields" differs from ${list[0].where}`);
    }
  }
  const valueOk = { number: (v) => /^-?\d+([.,]\d+)?$/.test(v), date: (v) => /^\d{4}-\d\d-\d\d$/.test(v), datetime: (v) => TIME.test(v), url: (v) => /^(https?:\/\/|mailto:|tel:)/.test(v), text: () => true };
  for (const p of [...pages, ...blocks]) {
    for (const { block } of p.md.chunks.filter((c) => c.block)) {
      const b = site.blockOf(p.l, block.name);
      if (!b || (p.live && !b.live)) { report('block-references', p.where, `the block "${block.name}" does not exist in the language ${p.l}${b ? ', or is not published' : ''}`); continue; }
      if (block.rest) report('block-values', p.where, `the reference to "${block.name}" cannot be read: ${block.rest}`);
      if ((b.mode === 'generated') !== (block.content !== null)) report('block-generated', p.where, b.mode === 'generated' ? `the block "${block.name}" needs content and {{/block}}` : `the block "${block.name}" must not have content`);
      if (block.content?.includes('{{block:')) report('block-generated', p.where, `the content of "${block.name}" contains another block`);
      for (const f of b.fields ?? []) {
        const value = block.values[f.name];
        if (value === undefined) { if (f.required) report('block-values', p.where, `the block "${block.name}" needs a value for "${f.name}"`); } else if (valueOk[f.type] && !valueOk[f.type](value)) report('block-values', p.where, `"${f.name}" of the block "${block.name}" is not of the type ${f.type}: ${value}`);
      }
      for (const key of Object.keys(block.values)) if (!(b.fields ?? []).some((f) => f.name === key)) report('block-values', p.where, `the block "${block.name}" has no field "${key}"`);
    }
  }
  const inside = (key, stack) => {
    const b = site.blockOf(...key.split('/'));
    if (!b) return;
    if (stack.includes(key)) { report('block-references', b.where, `the block contains itself: ${[...stack, key].join(' → ')}`); return; }
    for (const c of b.md.chunks) if (c.block) inside(`${b.l}/${c.block.name}`, [...stack, key]);
  };
  for (const key of Object.keys(site.blocks)) inside(key, []);

  // --- Rules for texts ---
  const E = 'config/editorial';
  const kinds = site.textTypes ?? {};
  for (const [id, kind] of Object.entries(kinds)) {
    if (!SLUG.test(id)) report('editorial', `${E}/types.json`, `"${id}" must consist of lower-case letters, digits and hyphens`);
    for (const key of Object.keys(kind)) if (!['label', 'useWhen'].includes(key)) report('editorial', `${E}/types.json`, `${id}: there is no field "${key}"`);
    if (!kind.useWhen) report('editorial', `${E}/types.json`, `${id}: "useWhen" is missing`);
    for (const l of languages) if (!kind.label?.[l]) report('editorial', `${E}/types.json`, `${id}: there is no label in the language ${l}`);
  }
  for (const f of listFiles(site.file(E)).filter((x) => x !== 'types.json')) {
    const [, l, , type, author, , authorType] = /^([^/]+)\/(general|types\/([^/]+)|authors\/([^/]+?)(\/([^/]+))?)\.md$/.exec(f) ?? [];
    const wrong = !l ? 'nobody follows rules in this place' : !languages.some((x) => x === l || baseOf(x) === l) ? `"${l}" is not a language of this website` : author && !authors[author] ? `there is no author "${author}"`
      : (type ?? authorType) && !Object.hasOwn(kinds, type ?? authorType) ? `the kind of text "${type ?? authorType}" is not defined in types.json` : !letters(readText(site.file(E, f))) ? 'the file is empty' : null;
    if (wrong) report('editorial', `${E}/${f}`, wrong);
  }
  for (const p of pages) if (p.textType && !Object.hasOwn(kinds, p.textType)) report('editorial', p.where, `the kind of text "${p.textType}" is not defined in ${E}/types.json`);
  const unsorted = pages.filter((p) => p.article && !p.textType);
  if (Object.keys(kinds).length && unsorted.length) note('editorial', `${E}/types.json`, `articles without "textType": ${unsorted.slice(0, 5).map((p) => p.where).join(', ')}${unsorted.length > 5 ? ` and ${unsorted.length - 5} more` : ''}`);

  // --- Customizations ---
  const types = { text: (v) => typeof v === 'string', number: (v) => typeof v === 'number', boolean: flag, date: (v) => /^\d{4}-\d\d-\d\d$/.test(v), datetime: (v) => TIME.test(v), url: (v) => /^(https?:\/\/|mailto:|tel:)/.test(v), list: Array.isArray };
  for (const [group, list] of Object.entries(site.fields)) {
    if (!['page', 'author', 'media'].includes(group)) report('custom-fields', 'config/fields.json', `there is no group "${group}"`);
    for (const [name, f] of Object.entries(list)) {
      if (!types[f.type]) report('custom-fields', 'config/fields.json', `"${name}" has no known type: ${f.type}`);
      for (const l of languages) if (!f.label?.[l]) report('custom-fields', 'config/fields.json', `"${name}" has no label in the language ${l}`);
    }
  }
  const customOf = (group, kind, custom, where, live) => {
    const defined = site.fields[group] ?? {};
    const applies = (f) => group !== 'page' || (f.appliesTo ?? ['article', 'page']).includes(kind);
    for (const [name, value] of Object.entries(custom ?? {})) {
      const f = defined[name];
      if (!f || !applies(f)) { report('custom-names', where, `custom.${name} is not defined for this type of content`); continue; }
      for (const v of f.localized && value && typeof value === 'object' ? Object.values(value) : [value]) if (types[f.type] && (!types[f.type](v) || (f.values && ![v].flat().every((x) => f.values.includes(x))))) report('custom-values', where, `custom.${name} does not fit: ${JSON.stringify(v)}`);
    }
    if (live) for (const [name, f] of Object.entries(defined)) if (f.required && applies(f) && (custom?.[name] === undefined || custom[name] === null || custom[name] === '')) report('custom-required', where, `custom.${name} is missing`);
  };
  for (const p of [...pages, ...blocks]) customOf('page', p.type, p.custom, p.where, p.live);
  for (const [id, a] of Object.entries(authors)) customOf('author', '', a.custom, `data/authors/${id}.json`, site.profiles.some((x) => x.id === id));
  for (const [name, m] of Object.entries(site.media)) customOf('media', '', m.custom, `data/media/${name}.json`, true);
  const own = Object.values(site.fields).flatMap((g) => Object.keys(g));
  for (const name of listFiles(site.file('design'), ['node_modules', 'nocms']).filter((n) => /\.(html|astro)$/.test(n))) for (const m of readText(site.file('design', name)).matchAll(/\bcustom\??\.([a-z][A-Za-z0-9]*)/g)) if (!own.includes(m[1])) report('design-fields', `design/${name}`, `custom.${m[1]} is not defined in config/fields.json`);
  const editors = site.json('config/editors.json', {});
  for (const [id, e] of Object.entries(editors)) {
    for (const key of Object.keys(e)) if (!site.defined.editor[key]) report('editors', 'config/editors.json', `${id}: there is no field "${key}"`);
    if (!e.name) report('editors', 'config/editors.json', `${id}: "name" is missing`);
    if (e.author && !authors[e.author]) report('editors', 'config/editors.json', `${id}: there is no author "${e.author}"`);
  }
  if (['backend', 'routing'].some((k) => listFiles(site.file('config', k)).length)) left('own-modules');
  if (existsSync(site.file('config/rules.md')) && letters(readText(site.file('config/rules.md')))) { left('own-rules'); left('own-rules-fixed'); }

  // --- Store module "files" ---
  const history = site.file('history');
  const changes = existsSync(history) ? listFiles(history).filter((n) => /^[^/]+\/change\.json$/.test(n)).map((n) => n.split('/')[0]) : [];
  if (config.store === 'files') {
    if (!changes.length) report('store-changes', 'history/', 'there is no recorded change');
    const state = {};
    const hash = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');
    const order = (n) => { const m = /^(.*?)(?:-(\d+))?$/.exec(n); return [m[1], Number(m[2] ?? 1)]; };
    for (const name of changes.sort((a, b) => { const [x, i] = order(a); const [y, j] = order(b); return x < y ? -1 : x > y ? 1 : i - j; })) {
      const where = `history/${name}`;
      let c;
      try { c = JSON.parse(readText(path.join(history, name, 'change.json'))); } catch (error) { report('store-changes', where, `change.json cannot be read: ${error.message}`); continue; }
      if (!['start', 'change', 'external', 'restore'].includes(c.kind)) report('store-changes', where, `"kind" cannot be "${c.kind}"`);
      if (!TIME.test(c.time ?? '') || new Date(c.time).toISOString().replace(/[-:]|\.\d+/g, '') !== order(name)[0]) report('store-changes', where, `the name does not fit the time ${c.time}`);
      const kept = new Set(listFiles(path.join(history, name, 'files')));
      for (const [f, what] of Object.entries(c.files ?? {})) {
        const stored = kept.delete(f);
        const expected = ['added', 'changed'].includes(what) && !c.notStored?.includes(f);
        if (stored !== expected) report('store-files', where, stored ? `${f} is stored, but listed as ${what}` : `${f} is missing in files/`);
        if (what === 'removed') delete state[f]; else state[f] = stored ? hash(path.join(history, name, 'files', f)) : null;
      }
      for (const f of kept) report('store-files', where, `${f} is stored, but not listed`);
    }
    const current = ['data', 'design', 'config'].flatMap((d) => listFiles(site.file(d), ['node_modules']).map((f) => `${d}/${f}`));
    const open = [...current.filter((f) => state[f] === undefined || (state[f] !== null && state[f] !== hash(site.file(f)))), ...Object.keys(state).filter((f) => !current.includes(f))];
    if (changes.length && open.length) note('store-state', 'history/', `not recorded yet: ${open.slice(0, 8).join(', ')}${open.length > 8 ? ` and ${open.length - 8} more` : ''}`);
    for (const { directory } of site.domains) if (existsSync(site.file(directory, 'history'))) report('store-public', `${directory}/history`, 'the history must not be public');
  }
}

export const safeDecode = (text) => { try { return decodeURI(text); } catch { return text; } };
