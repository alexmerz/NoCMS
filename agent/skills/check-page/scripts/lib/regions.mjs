// Country versions of a language, such as de-at with the "fallback" de-de. What a version does not have comes from its default version.
// Described in skills/create-page/references/country-versions.md. The render module astro and the check program have the same copy.
const REGION = /-([a-z]{2}|\d{3})$/;
export const regionOf = (l) => REGION.exec(l)?.[1];
export const baseOf = (l) => l.replace(REGION, '');

// Mistakes in the languages of data/site.json
export function regionProblems({ languages = {}, defaultLanguage }) {
  const problems = [];
  for (const [l, { fallback, label } = {}] of Object.entries(languages)) {
    if (fallback === undefined) continue;
    if (!languages[fallback] || fallback === l) problems.push(`"fallback" of ${l} must be another language of this website, not "${fallback}"`);
    else if (languages[fallback].fallback !== undefined) problems.push(`"fallback" of ${l} must be the default version, but ${fallback} has a "fallback" itself`);
    else if (baseOf(fallback) !== baseOf(l)) problems.push(`"fallback" of ${l} must be a version of the same language, not "${fallback}"`);
    if (!label) problems.push(`"label" of ${l} is missing. Every country version needs its own`);
    if (l === defaultLanguage) problems.push(`the primary language ${l} cannot have a "fallback"`);
  }
  return problems;
}

// Versions of one language without a default version: [['de-at', 'de-de'], …]
export function undecided(languages) {
  const groups = {};
  for (const l of Object.keys(languages)) if (languages[l].fallback === undefined) (groups[baseOf(l)] ??= []).push(l);
  return Object.values(groups).filter((g) => g.length > 1);
}

// The language alone, such as "de" for the default version de-de. Search engines use it for readers from all other countries
export const generalCode = (l, languages) => { const base = baseOf(l); return !languages[base] && Object.values(languages).some((x) => x.fallback === l) ? base : undefined; };

// The settings of a country version, completed with those of its default version
export function inherit(config) {
  const all = config.languages;
  if (!all) return config;
  const complete = ([l, own]) => { const from = all[own.fallback]; return [l, from ? { ...from, ...own, strings: { ...from.strings, ...own.strings } } : own]; };
  return { ...config, languages: Object.fromEntries(Object.entries(all).map(complete)) };
}

// Texts per language, such as { "de-de": "Wien" }, anywhere in the value
export function fillTexts(value, languages) {
  if (Array.isArray(value)) return value.map((v) => fillTexts(v, languages));
  if (!value || typeof value !== 'object') return value;
  const keys = Object.keys(value);
  if (keys.length && keys.every((k) => languages[k] && typeof value[k] === 'string')) {
    const result = { ...value };
    for (const [l, { fallback }] of Object.entries(languages)) if (fallback && result[l] === undefined && value[fallback] !== undefined) result[l] = value[fallback];
    return result;
  }
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fillTexts(v, languages)]));
}

// Published pages: { l, name, variantGroup, notShownIn }. Returns the pages a country version shows from its default version ("origin" is the
// page there), and under which other name a page of its own has to be found
export function borrow(pages, languages) {
  const borrowed = [];
  const names = {};
  for (const [l, { fallback }] of Object.entries(languages)) {
    if (!fallback) continue;
    const own = pages.filter((p) => p.l === l);
    for (const p of pages.filter((x) => x.l === fallback)) {
      const name = l + p.name.slice(fallback.length);
      const instead = own.find((o) => p.variantGroup && o.variantGroup === p.variantGroup) ?? own.find((o) => o.name === name);
      if (instead) names[name] = instead;
      else if (!p.notShownIn?.includes(l)) borrowed.push({ ...p, l, name, origin: p });
    }
  }
  return { borrowed, names };
}

// Pages in all languages with the same content
export const groupKey = (p) => p.variantGroup ?? p.id;
