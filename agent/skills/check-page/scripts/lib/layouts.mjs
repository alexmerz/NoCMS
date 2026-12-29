// Which layout a page gets, from config/layouts.json. Described in skills/render/references/layouts.md of the plugin.
// The core of the render module astro and the check program each have a copy of this file, which must be identical.
export const STANDARD = 'standard';
export const RESERVED = [STANDARD, 'page', 'article', 'category', 'tag', 'author', 'redirect'];
export const ELEMENTS = ['title', 'byline', 'authorNames', 'published', 'review', 'updated', 'abstract', 'leadImage', 'text', 'categories', 'tags', 'hashtags', 'authors', 'sources', 'changes'];
export const CRITERIA = ['type', 'primaryCategory', 'category', 'tag', 'author', 'language'];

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
  keys('the file', file, ['default', 'layouts', 'rules'], ['layouts']);
  const layouts = object(file.layouts) ? file.layouts : {};
  if (!Object.keys(layouts).length) problems.push('"layouts" names no layout');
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
  list(file.rules).forEach((rule, i) => {
    const what = `rule ${i + 1}`;
    if (!keys(what, rule, ['layout', 'when', 'not'], ['layout', 'when'])) return;
    if (rule.layout !== undefined && !exists(rule.layout)) problems.push(`${what}: there is no layout "${rule.layout}"`);
    for (const part of ['when', 'not']) {
      if (rule[part] === undefined) continue;
      if (!object(rule[part]) || !Object.keys(rule[part]).length) { problems.push(`${what}: "${part}" needs at least one criterion`); continue; }
      for (const [criterion, value] of Object.entries(rule[part])) {
        const own = criterion.startsWith('custom.');
        if (own ? !fields[criterion.slice(7)] : !CRITERIA.includes(criterion)) problems.push(`${what}: there is no criterion "${criterion}"`);
        else if (!list(value).length) problems.push(`${what}: "${criterion}" has no value`);
        else for (const v of list(value)) if (!known(criterion, v)) problems.push(`${what}: there is no ${criterion} "${v}"`);
      }
    }
  });
  return problems;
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
