# Long overviews and archive pages

Every category, every tag and every author has a page that lists their articles. With each new article, it gets longer. You decide what should happen then. Claude asks during the setup, and once if your website already exists.

| Your decision | What visitors see |
| --- | --- |
| **Archive pages by month or by week** | The overview shows the newest articles, 20 unless you want another number. Below, it links to the archive: December 2026, November 2026 and so on |
| **Only the newest articles** | The overview shows the newest 20, or as many as you want. Older articles stay online, but visitors only find them through links and search engines |
| **All articles** | Everything on one page, which can get very long |

By month suits most websites. By week only makes sense if you publish many articles every week.

## Why months and not page numbers

With numbered pages, every new article moves all others on: what was on page 2 yesterday is on page 3 today. Without a database, all these pages have to be generated again each time. A month that is over stays as it is, and so does its address:

- `https://example.com/en/web/2026-12/` for December 2026
- `https://example.com/en/web/2026-w52/` for week 52. Weeks begin on Monday

Archive pages only exist where an overview does not show everything itself. If you have given an overview a [fixed order](layouts.md#overviews), such as for products, it always shows everything.

## An archive of the whole website

If you want, there is also one archive with the articles of all categories, again by month or by week: `https://example.com/en/archive/` with the newest articles, and `https://example.com/en/archive/2026-12/` for December 2026. You choose the word in the address for each language, and whether it is in the navigation or the footer.

## A divided sitemap

The sitemap tells search engines which pages exist. One file may contain at most 50,000 addresses. Large websites can divide it by month or week as well. The address `sitemap.xml` stays the same, so you do not have to change anything at Google. Most websites do not need this. Claude points it out when it gets close.

## Say, for example

- "Divide the overviews into archive pages by month."
- "I want an archive with all articles by month. Put it into the footer."
- "Show only the newest 10 articles in the overviews."
- "Show all articles on one page again."
- "Divide the sitemap by month."

If archive pages disappear because you change your mind, Claude offers to redirect their addresses to the overview.

How it works in detail is described in [archives.md](../agent/skills/create-page/references/archives.md).
