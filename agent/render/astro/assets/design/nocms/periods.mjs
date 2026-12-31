// Months and weeks for archive pages and sitemaps, see archives.md of the skill create-page
// The same file is in design/nocms/ of the render module astro and in the skill check-page
export const UNITS = ['month', 'week'];
export const DEFAULT_LIMIT = 20;

// The texts for archive pages and for overlays of embeds are only needed by websites that have some
export const textsNeeded = (keys, config, overlays) => keys.filter((key) => overlays || !key.startsWith('embed')).filter((key) => !key.startsWith('archive') || (key.startsWith('archiveAll') ? [config.siteArchive] : [config.overviewArchive, config.siteArchive]).some((unit) => UNITS.includes(unit)));

const formats = new Map();
const parts = (time, timeZone) => {
  if (!formats.has(timeZone)) formats.set(timeZone, new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }));
  return Object.fromEntries(formats.get(timeZone).formatToParts(time).map((x) => [x.type, x.value]));
};

// '2026-12' or '2026-w52', as part of an address. Weeks begin on Monday, the first one has the first Thursday of the year (ISO 8601)
export function periodOf(value, unit, timeZone) {
  const time = new Date(value);
  if (Number.isNaN(time.getTime())) return null;
  const p = parts(time, timeZone);
  if (unit === 'month') return `${p.year}-${p.month}`;
  const day = new Date(Date.UTC(p.year, p.month - 1, p.day));
  day.setUTCDate(day.getUTCDate() + 4 - (day.getUTCDay() || 7)); // its Thursday
  const year = day.getUTCFullYear();
  return `${year}-w${String(Math.floor((day - Date.UTC(year, 0, 1)) / 864e5 / 7) + 1).padStart(2, '0')}`;
}

// weekText: "archiveWeek" from "strings"
export function periodLabel(period, language, weekText) {
  const [year, rest] = period.split('-');
  if (rest.startsWith('w')) return weekText.replace('{week}', String(Number(rest.slice(1)))).replace('{year}', year);
  return new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(year, rest - 1, 1)));
}

export function archiveProblems({ overviewArchive: archive, siteArchive: all, overviewLimit: limit, sitemapSplit: split, languages = {} }) {
  const problems = [];
  if (archive !== undefined && !['none', ...UNITS].includes(archive)) problems.push(`"overviewArchive" cannot be "${archive}"`);
  if (limit !== undefined && limit !== 'all' && !(Number.isInteger(limit) && limit > 0)) problems.push('"overviewLimit" must be a number from 1, or "all"');
  if (UNITS.includes(archive) && limit === 'all') problems.push('"overviewLimit" cannot be "all" together with an archive: there would be nothing left for it');
  if (all !== undefined && !['none', ...UNITS].includes(all)) problems.push(`"siteArchive" cannot be "${all}"`);
  if (UNITS.includes(all)) for (const [l, language] of Object.entries(languages)) if (!language.archivePath) problems.push(`"archivePath" of ${l} is missing. "siteArchive" needs it`);
  if (split !== undefined && !['none', ...UNITS].includes(split)) problems.push(`"sitemapSplit" cannot be "${split}"`);
  return problems;
}

// lists: the articles of an overview, or those written and those reviewed by an author, newest first
// The archive of the whole website (all) always has periods, and never lists everything itself
// shown: what the page itself lists. periods: what its archive pages list, newest first. Empty if the page shows everything anyway
export function divide(lists, config, all = false) {
  const wanted = all ? config.siteArchive : config.overviewArchive;
  const unit = UNITS.includes(wanted) ? wanted : null;
  const limit = all && !Number.isInteger(config.overviewLimit) ? DEFAULT_LIMIT : config.overviewLimit ?? (unit ? DEFAULT_LIMIT : 'all');
  const shown = limit === 'all' ? lists : lists.map((list) => list.slice(0, limit));
  const periods = new Map();
  if (unit && (all || lists.some((list, i) => list.length > shown[i].length))) {
    lists.forEach((list, i) => { for (const s of list) {
      const period = periodOf(s.displayPublished, unit, config.timeZone);
      if (!period) continue;
      if (!periods.has(period)) periods.set(period, lists.map(() => []));
      periods.get(period)[i].push(s);
    } });
  }
  return { shown, periods: [...periods].sort(([a], [b]) => (a < b ? 1 : -1)).map(([period, own]) => ({ period, lists: own })) };
}
