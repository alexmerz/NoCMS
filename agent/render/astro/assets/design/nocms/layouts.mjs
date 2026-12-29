// Which layout a page gets, from config/layouts.json. Described in skills/render/references/layouts.md of the plugin.
// The core of the render module astro and the check program each have a copy of this file, which must be identical.
export const STANDARD = 'standard';
export const RESERVED = [STANDARD, 'page', 'article', 'category', 'tag', 'author', 'redirect'];
export const ELEMENTS = ['title', 'byline', 'authorNames', 'published', 'review', 'updated', 'abstract', 'leadImage', 'text', 'categories', 'tags', 'hashtags', 'authors', 'sources', 'changes'];
export const CRITERIA = ['type', 'primaryCategory', 'category', 'tag', 'author', 'language'];
export const OVERVIEW_ELEMENTS = ['title', 'published', 'abstract'];
export const OVERVIEW_CRITERIA = ['category', 'tag', 'language'];
export const ORDERS = ['date', 'title', 'navigation'];

const list = (v) => (v === undefined || v === null ? [] : [v].flat());
const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// Problems of the file itself. known(criterion, value) says whether there is such a category, tag and so on
export function layoutProblems(file, fields, known) {
  if (!object(file)) return ['must be an object'];
  const problems = [];
  const keys = (what, value, allowed, required) => {
    if (!object(value)) { problems.push(`${what} must be an object`); return false; }
    for (const k of Object.keys(value)) if (!allowed.includes(k)) problems.push(`${what}: there is no property "${k}"`);
    for (const k of required) if (value[k] === undefined) problems.push(`${what}: "${k}" is missing`);
    return true;
  };
  keys('the file', file, ['default', 'layouts', 'rules', 'overviews'], file.overviews === undefined ? ['layouts'] : []);
  const layouts = object(file.layouts) ? file.layouts : {};
  if (file.layouts === undefined) { for (const k of ['default', 'rules']) if (file[k] !== undefined) problems.push(`"${k}" needs "layouts"`); } else if (!Object.keys(layouts).length) problems.push('"layouts" names no layout');
  const exists = (name) => name === STANDARD || Object.hasOwn(layouts, name);
  for (const [name, layout] of Object.entries(layouts)) {
    const what = `the layout "${name}"`;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) problems.push(`${what}: names consist of lower-case letters, digits and hyphens`);
    if (RESERVED.includes(name)) problems.push(`${what}: this name is reserved`);
    if (!keys(what, layout, ['purpose', 'elements'], ['purpose', 'elements'])) continue;
    const elements = list(layout.elements);
    if (new Set(elements).size < elements.length) problems.push(`${what}: an element is there twice`);
    for (const e of elements) if (!ELEMENTS.includes(e) && !(String(e).startsWith('custom.') && fields[String(e).slice(7)])) problems.push(`${what}: there is no element "${e}"`);
    for (const e of ['title', 'text']) if (!elements.includes(e)) problems.push(`${what}: "${e}" belongs to every layout`);
    if (elements.includes('byline') && ['authorNames', 'published'].some((e) => elements.includes(e))) problems.push(`${what}: "byline" already contains "authorNames" and "published"`);
  }
  if (file.default !== undefined && !exists(file.default)) problems.push(`"default": there is no layout "${file.default}"`);
  if (file.rules !== undefined && !Array.isArray(file.rules)) problems.push('"rules" must be a list');
  const criteria = (what, rule, allowed) => {
    for (const part of ['when', 'not']) {
      if (rule[part] === undefined) continue;
      if (!object(rule[part]) || !Object.keys(rule[part]).length) { problems.push(`${what}: "${part}" needs at least one criterion`); continue; }
      for (const [criterion, value] of Object.entries(rule[part])) {
        const own = criterion.startsWith('custom.');
        if (own && allowed === CRITERIA ? !fields[criterion.slice(7)] : !allowed.includes(criterion)) problems.push(`${what}: there is no criterion "${criterion}"`);
        else if (!list(value).length) problems.push(`${what}: "${criterion}" has no value`);
        else for (const v of list(value)) if (!known(criterion, v)) problems.push(`${what}: there is no ${criterion} "${v}"`);
      }
    }
  };
  list(file.rules).forEach((rule, i) => {
    const what = `rule ${i + 1}`;
    if (!keys(what, rule, ['layout', 'when', 'not'], ['layout', 'when'])) return;
    if (rule.layout !== undefined && !exists(rule.layout)) problems.push(`${what}: there is no layout "${rule.layout}"`);
    criteria(what, rule, CRITERIA);
  });
  if (file.overviews !== undefined && (!Array.isArray(file.overviews) || !file.overviews.length)) problems.push('"overviews" must be a list with at least one entry');
  else list(file.overviews).forEach((rule, i) => {
    const what = `overview ${i + 1}`;
    if (!keys(what, rule, ['when', 'not', 'elements', 'order'], ['when'])) return;
    if (rule.elements === undefined && rule.order === undefined) problems.push(`${what}: "elements" or "order" is needed`);
    criteria(what, rule, OVERVIEW_CRITERIA);
    if (rule.elements !== undefined) {
      const elements = list(rule.elements);
      if (new Set(elements).size < elements.length) problems.push(`${what}: an element is there twice`);
      for (const e of elements) if (!OVERVIEW_ELEMENTS.includes(e)) problems.push(`${what}: there is no element "${e}"`);
      if (!elements.includes('title')) problems.push(`${what}: "title" belongs to every overview`);
    }
    if (Array.isArray(rule.order)) {
      if (!rule.order.length) problems.push(`${what}: "order" names no article`);
      if (new Set(rule.order).size < rule.order.length) problems.push(`${what}: an article is there twice`);
      for (const id of rule.order) if (!known('article', id)) problems.push(`${what}: there is no article "${id}"`);
    } else if (rule.order !== undefined && !ORDERS.includes(rule.order)) problems.push(`${what}: there is no order "${rule.order}"`);
  });
  return problems;
}

// overview: { kind: 'category' or 'tag', id, language }, pathOf(id): a category with its parents
// Returns { elements, order, reason }, or { problem } if it is not clear
export function overviewOf(file, overview, pathOf) {
  const values = { category: overview.kind === 'category' ? pathOf(overview.id) : [], tag: overview.kind === 'tag' ? [overview.id] : [], language: [overview.language] };
  const fits = ([criterion, wanted]) => list(wanted).some((v) => values[criterion].includes(v));
  const found = list(file?.overviews).map((rule, i) => ({ ...rule, number: i + 1 })).filter((rule) => Object.entries(rule.when).every(fits) && !Object.entries(rule.not ?? {}).some(fits));
  const results = found.map((rule) => ({ elements: rule.elements ?? OVERVIEW_ELEMENTS, order: rule.order ?? 'date' }));
  const key = (x) => JSON.stringify([[...x.elements].sort(), x.order]);
  if (new Set(results.map(key)).size > 1) return { problem: `several entries of "overviews" fit: ${found.map((rule) => rule.number).join(', ')}` };
  return results.length ? { ...results[0], reason: `overview ${found.map((rule) => rule.number).join(', ')}` } : { elements: OVERVIEW_ELEMENTS, order: 'date', reason: 'normal' };
}

// items: articles, newest first. navigation: the addresses in the main navigation. What "order" does not name comes last and stays newest first
export function arrange(items, order, navigation, language) {
  if (order === 'date') return items;
  if (order === 'title') return [...items].sort((a, b) => a.title.localeCompare(b.title, language));
  const place = (item) => { const i = order === 'navigation' ? navigation.indexOf(item.address) : order.findIndex((id) => id === item.id || id === item.variantGroup); return i < 0 ? Infinity : i; };
  return [...items].sort((a, b) => (place(a) === place(b) ? 0 : place(a) - place(b)));
}

// page: { type, language, primaryCategory, categories (all of them), tags, authors, custom, template }, pathOf(id): a category with its parents
// Returns { layout, reason }, or { problem } if it is not clear. Never decides by order or likelihood
export function layoutOf(file, page, pathOf) {
  const exists = (name) => name === STANDARD || Object.hasOwn(file.layouts, name);
  if (page.template) return exists(page.template) ? { layout: page.template, reason: '"template" of the page' } : { problem: `"template" names the layout "${page.template}", which is not in config/layouts.json` };
  const values = {
    type: [page.type], language: [page.language], tag: list(page.tags), author: list(page.authors),
    primaryCategory: page.primaryCategory ? pathOf(page.primaryCategory) : [], category: list(page.categories).flatMap(pathOf),
  };
  const fits = ([criterion, wanted]) => {
    const has = criterion.startsWith('custom.') ? list(page.custom?.[criterion.slice(7)]) : values[criterion];
    return list(wanted).some((w) => has.includes(w));
  };
  const found = list(file.rules).map((rule, i) => ({ ...rule, number: i + 1 })).filter((rule) => Object.entries(rule.when).every(fits) && !Object.entries(rule.not ?? {}).some(fits));
  const names = [...new Set(found.map((rule) => rule.layout))];
  if (names.length > 1) return { problem: `several layouts fit: ${found.map((rule) => `"${rule.layout}" (rule ${rule.number})`).join(', ')}` };
  if (names.length) return { layout: names[0], reason: `rule ${found.map((rule) => rule.number).join(', ')}` };
  return file.default ? { layout: file.default, reason: 'default' } : { problem: 'no rule fits, and there is no "default"' };
}
