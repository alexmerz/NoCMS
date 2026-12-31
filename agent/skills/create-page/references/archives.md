# Long lists: overviews, archive pages, sitemap

Part of the [data format](data-format.md). Overviews of categories and tags, and the pages of authors, get longer with every article. Numbered pages (`/page/2/`) do not fit a website without a database: with each new article, everything moves on by one, and all of them have to be generated again.
Archive pages by month or week avoid this. A month that is over stays as it is, and its address never changes its meaning.

## The decision

The user decides, never you. Ask during the setup, and once on existing websites. Explain it in plain words:

1. **"Should long overviews be divided into archive pages?"** If yes: **by month or by week?** By month suits most websites. By week only makes sense with many articles in every week.
2. **If not: "Should an overview show only the newest articles, or all of them?"** Always get an explicit answer. Suggest the newest 20. Say what it means: older articles stay online and in the sitemap, but visitors only find them through links, other categories and tags.
   With all of them, pages can get very long.
3. **"Should there also be an archive of the whole website, with the articles of all categories by month?"** Only if the user wants it, by month or by week. Suggest none, because the overviews are enough for most websites. It does not depend on the first two answers.

| `overviewArchive` | `overviewLimit` | Result |
| --- | --- | --- |
| `month` or `week` | a number, default 20 | The overview shows the newest articles and links to its archive pages |
| `none` or missing | a number | The overview shows the newest articles only |
| `none` or missing | `all` or missing | The overview shows all articles. Missing means that nobody has decided yet |

Both apply to the whole website: categories, tags, and the pages of authors, there for written and reviewed articles separately. If `overviews` in `config/layouts.json` gives an overview an `order` other than `date`, it always shows everything and has no archive pages: a fixed order must not be cut off.

## Archive pages

- **When:** as soon as an overview has more articles than it shows. Then there is one page for every month or week with at least one article, including the newest ones. An archive page always shows all of its articles, newest first.
- **Address:** below the overview, `/en/web/2026-12/` or `/en/web/2026-w52/`, the same in all languages.
- **Which month:** the one of `displayPublished` in the `timeZone` of the website. Weeks follow ISO 8601: they begin on Monday, and the first one contains the first Thursday of the year. So December 31 can belong to week 1 of the next year.
- **Links:** the overview links to all of its archive pages under the heading `archive`. An archive page links to the next newer and older one, and in the breadcrumb to the overview. The language selection leads to the same month, otherwise to the overview.
- **Search engines:** `index, follow`, with their own URL as `canonical`. In a country version, an archive page with only shown articles has that of the default version, if it exists there.
- Texts link to the overview (`category:web`), not to an archive page.

**Texts:** those in `strings` beginning with `archive` are only needed with archive pages, and those beginning with `archiveAll` only with `siteArchive`. Add and translate them for every language when the user decides for an archive, never before.

**A new article** changes the overview, the archive page of its month or week and, if this is a new one, the one before. All others stay as they are.

**Changes later:** switching from month to week or to `none` removes addresses that may be known to search engines. Name their number, and offer redirects to the overview for those that were online, see "Removing addresses" in [addresses.md](addresses.md). The same applies to a higher `overviewLimit` if overviews then no longer need an archive.
Changing `displayPublished` can move an article to another archive page. Its own address stays.

## Archive of the whole website

With `siteArchive` set to `month` or `week`, every language with articles also has a page with the articles of all categories, at the address `archivePath` of the language, such as `/en/archive/`. Ask for this word in every language, and suggest one.

- It shows the newest articles, as many as `overviewLimit` says, or 20 with `all`, and links to all months or weeks: `/en/archive/2026-12/`. These exist from the first article on. Everything else is as described under "Archive pages".
- Its title is `archiveAll`, its description `archiveAllDescription` with the name of the website as `{name}`.
- Nothing leads there by itself. Ask whether it should be in the navigation (`{ "label": "Archive", "archive": true }`) or in the footer, which is part of the design. In texts, `[All articles](archive:all)` leads there.
- Each new article also changes this page and its present month or week.

## Sitemap

Search engines read at most 50,000 addresses and 50 MB from one sitemap. `sitemapSplit` divides it:

| `sitemapSplit` | Files |
| --- | --- |
| `none` or missing | `sitemap.xml` with everything |
| `month` or `week` | `sitemap.xml` only names the others: `sitemap-pages.xml` with pages, overviews, authors and the first page of the archive of the whole website, and `sitemap-2026-12.xml` or `sitemap-2026-w52.xml` with the articles published at that time and the archive pages whose newest article is from that time |

`sitemap.xml` keeps its address, so nothing has to be changed in the search engines. Suggest `none` for a new website. Suggest dividing it from about 10,000 addresses, or if the user wants to see in the Search Console which months are indexed. It does not depend on `overviewArchive`.
