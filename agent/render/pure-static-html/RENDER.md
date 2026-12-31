# Render module: pure-static-html

Turns the content into plain HTML files, CSS, a sitemap and RSS feeds. What the server and its
requirements are is described by the backend module, what happens to old addresses by the routing module. Only pages with `status: published` are generated.

If a language has a `fallback`, read [country-versions.md](../../skills/create-page/references/country-versions.md) first. Generate every page a country version shows as a complete page of this version: with its address, navigation, texts of its own and `lang`, and
with the `canonical` described there.

If `data/site.json` has `domains`, read [domains.md](../../skills/create-page/references/domains.md) first. Everything here then applies to the directory of each domain, with its own address as `<baseUrl>` and its own primary language.

## Setup for a new website

- Copy `assets/page.html`, `assets/block.html`, `assets/redirect.html` and `assets/style.css` to `design/`.
- With overlays for embeds, also `assets/embeds.js`, see [EMBEDS.md](EMBEDS.md).
- Copy the texts from `assets/strings.json` to the `strings` of every language in `data/site.json`
  and translate them. Keep the parts in braces such as `{authors}`.

## Scope

| Changed | Generate again |
| --- | --- |
| A page | This page and the sitemap. For the start page of the primary language, also `www-public/index.html` |
| An article | The article, the overview pages of all its categories (with their parents) and tags, the pages of its authors and reviewers, before and after the change, the pages linking to it if its title or address changed, the feed of the language and the sitemap |
| With `overviewArchive` or `siteArchive`, in addition | The archive page of the month or week of the article, for each of these overview and author pages, and the first page of the archive of the whole website. If it is new or removed, also the next newer and older one. Not the other archive pages |
| An author | Their page in all languages, all articles they wrote or reviewed, and the sitemap |
| Anything in the default version of a language | The same in all country versions that show it, see [country-versions.md](../../skills/create-page/references/country-versions.md) |
| Variants added, removed, published, unpublished or with a new address | In addition, all variants of the group |
| An image | Its sizes and all pages using it. For images in `design/page.html`, all pages |
| A block, or its template in `design/blocks/` | All pages using it, also through other blocks |
| `design/block.html` | All pages with blocks |
| A template in `design/templates/` | All pages with this layout |
| `config/layouts.json` | All pages whose layout, or its elements, changed. Overview pages whose entry in `overviews` changed |
| `data/block-categories.json` | Nothing |
| `data/categories.json` or `data/tags.json` | The overview pages of the changed entry, its parents and children, all articles using them, their feeds and the sitemap |
| `data/redirects.json`, or the routing module | The forwarding pages |
| `data/site.json` or `design/page.html` | All pages, `www-public/index.html`, sitemap and feeds |
| `config/fields.json` | All pages with a changed field |
| `config/rules.md` | Whatever the changed rule affects |
| `design/redirect.html` | All forwarding pages, with `rootPage` `redirect` also `www-public/index.html` |
| `design/style.css`, `design/embeds.js` | Only the copy in `www-public/` |
| `data/third-party.json` | All pages with an embed of the changed server |

When a page is removed or unpublished, remove its HTML file and generate everything again that the table
names for it. If a category, tag or author has no published article left, remove its page.

## Mark

Every generated file contains the comment `Made with Text-Centipede NoCMS`, invisible to visitors and with exactly this text:

| File | Comment |
| --- | --- |
| HTML, including forwarding pages and the error page | `<!-- Made with Text-Centipede NoCMS -->` in a line of its own directly after `<!DOCTYPE html>`. If a template in `design/` lacks it, add it there |
| `sitemap.xml`, `feed.xml` | `<!-- Made with Text-Centipede NoCMS -->` in a line of its own directly after the XML declaration, which has to stay first |
| `robots.txt` | `# Made with Text-Centipede NoCMS` as the first line |

`style.css`, `embeds.js` and images are only copied and stay as they are.

## HTML pages

Pages, articles, categories, tags and authors have a logical address, as described in
[addresses.md](../../skills/create-page/references/addresses.md). `urlStyle` in `data/site.json` turns it
into a file and a URL:

| Logical address | `urlStyle` | File in `www-public/` | URL |
| --- | --- | --- | --- |
| `en` | both | `en/index.html`, for the primary language also `index.html` | `<baseUrl>/en/`, for the primary language `<baseUrl>/` |
| `en/about` | `directory` | `en/about/index.html` | `<baseUrl>/en/about/` |
| `en/about` | `file` | `en/about.html` | `<baseUrl>/en/about.html` |

**The top level:** `rootPage` in `data/site.json` decides about `www-public/index.html`, see [addresses.md](../../skills/create-page/references/addresses.md). With `primary` and `copy`, it is the start page of the
primary language, generated a second time for this place: the same content, metadata and canonical, only the relative links differ. The start page is the current page on both. With `primary`, its URL is `<baseUrl>/`
everywhere: in links, `canonical`, `og:url`, `hreflang` including `x-default`, breadcrumbs, structured data, sitemap and feed. With `copy` and `redirect`, it is `<baseUrl>/<language>/`, as for the other languages.
It is in the sitemap once, with its URL.

All pages are based on `design/page.html`, those with a layout of their own on `design/templates/<layout>.html`, see Layouts below. They repeat its header, navigation, footer and page width, see "One frame for all pages" in the `render` skill. Copy everything outside the placeholders unchanged:

| Placeholder | Content |
| --- | --- |
| `{{site_name}}` | `name` from `site.json` |
| `{{language}}` | Language key of the page |
| `{{title}}` | `title` of the page |
| `{{seo_title}}` | `seoTitle`, otherwise `title` – `name` of the website |
| `{{seo_description}}` | `seoDescription`, otherwise `abstract` |
| `{{robots}}` | `robotsIndex` and `robotsFollow` with their defaults, separated by a comma, e.g. `index, follow`. Both are independent of each other |
| `{{social}}` | Metadata for social networks, see below |
| `{{canonical}}` | `canonical`. If it is missing, the URL of the page |
| `{{alternates}}` | Links to the language variants for search engines, see Language selection |
| `{{structured_data}}` | Data for search engines, see [STRUCTURED-DATA.md](STRUCTURED-DATA.md) |
| `{{root}}` | Relative path from the file to the top level of `www-public/`: `../`, `../../` …, empty at the top level |
| `{{home}}` | Relative path from the file to the directory of the language: empty, `../` …, `en/` at the top level |
| `{{home_url}}` | Link to the start page of the language, see Links |
| `{{breadcrumb}}` | See below |
| `{{navigation}}` | One `<li><a href="…">…</a></li>` per entry of this language, with `aria-current="page"` on the current page |
| `{{language_selection}}` | See below |
| `{{strings.…}}` | Text from the `strings` of this language |
| `{{content}}` | The content, see below |
| `{{part.<element>}}` | A single element instead of `{{content}}`, only in `design/templates/`, see Layouts |
| `{{image.<file name>}}` | An image from `data/media/`, such as a logo, see Images in templates |
| `{{custom.<field>}}`, `{{custom.<field>.label}}` | Value and label of a customized page field, see below |

Escape `&`, `<`, `>` and `"` in text and attributes. Leave out lines consisting only of placeholders that
are empty.

**Language selection:** With several languages, a
`<nav class="languages" aria-label="{{strings.languages}}">` with a `<ul>`. One entry per language,
linking to its start page, with the `label` as text and `lang` and `hreflang` on the link. The
language of the page gets `aria-current="true"`. With only one language, the placeholder is empty.
If the page has a published variant in a language, link to it instead of the start page. On overview
pages, link to the overview page of the same category or tag in that language, if there is one, and on
author pages accordingly. A page a country version shows from its default version counts as its variant here.

**Alternates:** If at least two variants of a `variantGroup` are published, `{{alternates}}` contains one
`<link rel="alternate" hreflang="…" href="…">` per line for each of them, including the page itself, with
the full URL. Add `hreflang="x-default"` with the variant in the primary language, if there is one. It
makes no difference whether the variants are synchronized. If the default version of a language has country versions and there is no
language without a country, add its URL a second time with the language alone, such as `de` for `de-de`. Leave out pages shown from the default version, and variants with `robotsIndex: noindex` or a
`canonical` of their own, and leave the placeholder empty on these pages and if fewer than two remain.

**Breadcrumb:** For articles, categories, tags and authors,
`<nav class="breadcrumb" aria-label="{{strings.breadcrumb}}">` with an `<ol>`: the start page with the text
`{{strings.home}}`, then for articles and categories the path of categories (for articles the
`primaryCategory`), and at the end the page itself as `<li aria-current="page">` without a link. For
normal pages, it is empty.

**Social:** One `<meta property="…" content="…">` per line:

- `og:type` (`article`, `profile` for authors, otherwise `website`), `og:site_name`, `og:title` (`title`), `og:description` (like
  `{{seo_description}}`) and `og:url` (like `{{canonical}}`)
- for articles `article:published_time` (`displayPublished`) and, if set, `article:modified_time`
  (`date` of the newest entry in `changes`)
- with a lead image, or for authors with an `image`, `og:image` (full URL), `og:image:width`, `og:image:height` and `og:image:alt`, and
  for articles and pages `<meta name="twitter:card" content="summary_large_image">`
- without such an image, the same five lines for `defaultImage` from `data/site.json`, if it is set. This includes overview pages, but not forwarding pages and
  the error page. The default image is not shown on the page

**Content of pages and articles:** In this order:

1. `<h1>` with the title
2. For articles, `<p class="meta">` with the `byline`: the authors, separated by commas and linked to their
   pages, and `displayPublished`. Authors are always shown with their `honorificPrefix` before the name. For the
   format, see Dates.
   With a review, a second `<p class="meta">` with the `review` text, reviewers linked in the same way.
   With `authorPages` set to `false` in `data/site.json`, there are no author pages: leave out all links to them, and `url` in the structured data. `sameAs` with the `profiles` takes its place
   For articles and pages with `changes`, unless `changeInfo` is `none`, another `<p class="meta">` with the `updated` text and the date of
   the newest entry, or the `corrected` text if that is a `correction`. With `count` and `list`, followed by ` · ` and
   the `changeCount` text. With `list`, this text links to `#changes`
3. `<p class="abstract">` with the `abstract`, if there is one
4. The lead image, like every other image
5. The converted Markdown
6. For articles, `<dl class="terms">` with one `<div><dt>…</dt><dd>…</dd></div>` each for categories, tags
   and hashtags. The `dt` is the text from `strings`. Separate entries with commas. The
   primary category comes first. Categories, written with their parents (`Web › Accessibility`), and tags
   link to their overview page. Hashtags have a `#` and no link. Leave out empty groups, and the
   `<dl>` if all are empty
7. For articles, `<section class="authors">` with `<h2>` and the text `writtenBy`. For each author one
   `<div class="author">`: if there is an `image`, the image without visible metadata like in a template, then
   `<p class="author-name">` with the linked name and, after a comma, the `jobTitle`, and `<p>` with the
   `summary`
8. With `sources`, `<section class="sources">` with `<h2>` and the text `sources`, and an `<ol>` with one `<li>` per source: `title`, linked to its `url`, then
   `author`, `publisher`, `year` and the `accessed` text, separated by commas, as far as they exist. Sources of blocks on the page follow those of the page. Leave out
   those with the same `url`, or without one the same `title`
9. With `changes` and `changeInfo` `list`, `<section class="changes" id="changes">` with `<h2>` and the text `changes`, and a
   `<ul>` with one `<li>` per entry, newest first: `date`, with a `version` a comma and the `changeVersion` text, then a colon, for a
   `correction` `<strong>` with the `correction` text and a colon, and the `note`:
   `<li><time …>December 25, 2026</time>, version 1.1: <strong>Correction:</strong> …</li>`

**Layouts:** If the website has a `config/layouts.json`, [layouts.md](../../skills/render/references/layouts.md) says which layout a page gets. If that is not clear, do not generate the page and ask. Without this file, `template` in a page names its template.
`standard` is `design/page.html` with `{{content}}`. The template of any other layout is a complete page with the frame of `design/page.html`. Instead of `{{content}}`, it contains one `{{part.<element>}}` for each of its `elements`, arranged as the user wants:

| Placeholder | Output as in the list above |
| --- | --- |
| `{{part.title}}`, `{{part.abstract}}`, `{{part.leadImage}}`, `{{part.text}}`, `{{part.authors}}`, `{{part.sources}}`, `{{part.changes}}` | 1, 3, 4, 5, 7, 8 and 9 |
| `{{part.byline}}`, `{{part.review}}`, `{{part.updated}}` | The three `<p class="meta">` of 2. If the layout has no `changes`, `updated` never links to them |
| `{{part.authorNames}}`, `{{part.published}}` | `<p class="meta">` with only the names, linked as in the byline, or only `displayPublished` |
| `{{part.categories}}`, `{{part.tags}}`, `{{part.hashtags}}` | The `<div>` of this group from 6. Place them together in one `<dl class="terms">` |
| `{{custom.<field>}}` | Customized field, see below |

With such a layout, pages show authors and dates as well, if they have them. Names link to author pages only if there is one. Leave out elements without a value, together with an element around them that would be empty. The first image on the page is
the one without `loading="lazy"`, whatever its place. Metadata and structured data do not depend on the layout.

**Content of author pages:** In this order, each part only if there is a value:

1. `<h1>` with `honorificPrefix` and `name`
2. `<p class="meta">` with `jobTitle` and the `name` of the `affiliation`, linked to its `url`, separated by a
   comma
3. `<p class="abstract">` with the `summary`
4. The `image`, like every other image, with the default for visible metadata
5. The `bio`, one `<p>` per paragraph
6. `<h2>` with the text `expertise` and a `<ul>`. Entries with a `category` link to its overview page, if there is one
7. `<h2>` with the text `experience` and a `<p>`
8. `<h2>` with the text `credentials` and a `<ul>`: `name`, linked to its `url`, then `issuer` and `year`, separated by
   commas
9. `<h2>` with the text `profiles` and a `<ul>` with links with `rel="me"`
10. `<h2>` with the text `articles` and `<ul class="articles">` like on overview pages, but with `<h3>`
11. `<h2>` with the text `reviewedArticles` and the same list with the articles they reviewed

The `title` is the name as in the `<h1>`, `{{seo_description}}` is the `summary`. Author pages are always
`index, follow`.

**Content of overview pages:** In this order:

1. `<h1>` with the `label` of the category or tag
2. `<p class="abstract">` with the `description`, if there is one
3. For categories, `<ul class="subcategories">` with links to the direct subcategories that have an
   overview page. Leave it out if there are none
4. `<ul class="articles">` with all articles, or the newest ones according to `overviewLimit`, see [archives.md](../../skills/create-page/references/archives.md), sorted by `displayPublished`, newest first, then by `title`.
   Each `<li>` contains `<h2>` with the linked title, `<p class="meta">` with `displayPublished` and `<p>`
   with the `abstract`. If an entry in `overviews` of `config/layouts.json` fits, it decides the order and which of these are there,
   see "Overviews" in [layouts.md](../../skills/render/references/layouts.md). With the order `navigation`, a change of `navigation` in
   `data/site.json` changes these pages too

5. If it has archive pages, `<nav class="archive" aria-labelledby="archive">` with `<h2 id="archive">` and the text `archive`, and a `<ul>` with a link to each of them, newest first. The text is the month with the year,
   such as "December 2026", or `archiveWeek`. Author pages have the same at their end

**Archive pages** are built like overview pages: `<h1>` with `archiveTitle`, all articles of the month or week, for authors followed by `<h2>` with `reviewedArticles` and those reviewed, and a `nav` as above that only links to the next newer
(`archiveNewer`) and older one (`archiveOlder`). The breadcrumb contains the overview, and the month or week as its last entry. `{{seo_description}}` is `archiveDescription`. `{name}` is the `label` of the category or tag or the name of the author, `{period}` the month or week.

The first page of the **archive of the whole website** (`siteArchive`) is built like the overview of a tag, with `archiveAll` as `<h1>` and `archiveAllDescription` as description and abstract. `{name}` in its months or weeks is `archiveAll`.

The `title` of an overview page is the `label`. `{{seo_description}}` is the `description`, otherwise the
`overview` text from `strings`. Overview pages are always `index, follow` and have `og:type` `website`.

Never output `searchIntent`, `recheck`, `recheckFrom`, `recheckNote`, `lastModified`, `firstPublished`, `publishAt`, `embeds`, `synchronized` or the `version` of a page. A version is visible only in the
list of changes. Nothing from the store module is output.

**Dates:** Inside `<time datetime="…">` with the full value from the source, for example:

| `showTime` | English | German |
| --- | --- | --- |
| `false` | `December 24, 2026` | `24. Dezember 2026` |
| `true` | `December 24, 2026, 3:26 PM` | `24. Dezember 2026, 15:26 Uhr` |

Write the visible text in the usual form of the language, in the `timeZone` of the website and without
seconds or a leading zero in the hour (`9:30`, not `09:30`). With `showTime`, insert date and time into `dateTime` from `strings`. In metadata and the sitemap,
output the full value unchanged, regardless of `showTime`.

**Customized fields:** Fields from `config/fields.json` appear only where `design/page.html` or the template of a layout contains
their placeholder. Leave out every line containing a placeholder of a field that has no value on the
page. Therefore each field, with its HTML, is on one line of its own, for example:

```html
<p class="meta">{{custom.readingTime.label}}: {{custom.readingTime}}</p>
```

Write a `date` as a date without a time and a `datetime` always with the time. Separate the entries of a list with commas and output a
`url` as a link. For `boolean`, a line with only the label appears if the value is `true` and is
left out if it is `false`. Fields of authors and media are output only if `config/rules.md` says where.

**Blocks:** The format is described in [block-format.md](../../skills/blocks/references/block-format.md). At the place of the
reference, output the block in the language of the page with the template `design/blocks/<name>.html`, or `design/block.html` if there is none:

| Placeholder | Content |
| --- | --- |
| `{{block}}` | Name of the block |
| `{{title}}` | `title` of the block |
| `{{content}}` | The content, see below |
| `{{root}}`, `{{language}}`, `{{strings.…}}`, `{{image.…}}`, `{{custom.…}}` | Like in `design/page.html`, with the customized fields of the block |

`{{content}}` contains in this order, the first three only if `show` names them:

1. `<p class="block-title">` with the `title`
2. `<p class="meta">` with the `byline` and, after a review, another one with the `review` text, like in articles
3. `<p class="abstract">` with the `abstract`
4. `<p class="meta">` with the `updated` or `corrected` text, according to `changeInfo` of the block
5. The `leadImage`, if there is one
6. The converted text of the block with the values inserted, for `generated` the content from the page

Links and images in a block are relative to its source file. Convert them so that they are right from the page. Escape
values. Write a value of the type `date` or `datetime` as described under Dates. A block does not change the metadata, the structured data, the feed or the
sitemap of the page.

**Links:** All internal links are relative. They lead to exactly the URL of the target, so that it is the
same as its `canonical`: with `directory` they end in `/` and never in `index.html`. The current directory
is `./`. Replace links to `.md` files, `category:`, `tag:` and `author:` accordingly. A link with `{rel=…}` gets this `rel`, several values
separated by spaces. Images are at the top level of
`www-public/`: `{{root}}media/image.svg`.

**External links:** A link is external if it begins with `http://` or `https://` and its host is not the one of `baseUrl`, with or without
`www.`. Unless `externalLinksNewTab` is `false`, every external link in the content gets `target="_blank"` and `noopener` as the last value of its `rel`,
for example `<a href="https://example.org/" target="_blank" rel="sponsored noopener">`. This applies to the text, blocks, sources, author pages
and customized fields of the type `url`. All other links, including `mailto:` and `tel:`, never get a `target`. Links written directly in the
templates in `design/` are copied unchanged. When adding one there, write it according to the setting.

**Images:** Sizes, `srcset` and `loading` are described in [IMAGES.md](IMAGES.md). The metadata and the rules for what is visible are described in
[images.md](../../skills/create-page/references/images.md). Every image in the content is a `<figure>` with
`<img src alt width height>`, all texts in the language of the page, and a `<figcaption>`. It contains, on
one line in this order and only if they have a value, separated by a space:

```html
<span class="image-title">…</span> <span class="image-description">…</span> <span class="image-credit">…</span>
```

The credit is inserted into `imageCredit` from `strings`. Parts that should not be visible additionally get
the class `visually-hidden`, so only screen readers present them. For decoration, leave out the hidden parts,
and the `<figcaption>` if it is empty.

**Embeds:** If the text, a block or a template contains code that loads something from another server, read [EMBEDS.md](EMBEDS.md). Unless the website has decided otherwise, a placeholder takes its place.

**Images in templates:** `{{image.<file name>}}` in `design/page.html`, for example `{{image.logo.svg}}`, stands
for an image from `data/media/`. Without an addition, nothing but the image is visible.
`{{image.logo.svg show=title,credit}}` makes parts visible. The output is `<img>` followed by the same spans,
without `<figure>` and `<figcaption>`. Do not place the placeholder inside a link, because the link would
then be read out with all metadata.

## Other files

- `index.html`, only with `rootPage` `redirect`: from `design/redirect.html`, forwards to the primary language. `{{language}}` is the
  primary language, `{{target}}` the relative link to its start page, `{{canonical}}` its URL and
  `{{label}}` its `label`.
- Forwarding pages, only if the routing module has `pages` set to `yes`: for every entry with `to` in `data/redirects.json`, whatever its `status` is, the same page at the file of the `from` address.
  `{{target}}` and `{{canonical}}` lead to the `to` address and `{{label}}` is its title. Entries with the status 410 get no page. A file at their address is removed.
- `<language>/feed.xml`: one RSS 2.0 feed per language with its 20 latest articles, newest first,
  even if there are none yet. Sort by `displayPublished`. Each entry has `title`,
  `link` (URL of the page), `<guid isPermaLink="false">` with the `id`, `description` with the
  `abstract`, one `category` with the `label` per category (primary one first) and tag, and `pubDate` with `displayPublished` in
  the format `Thu, 24 Dec 2026 15:26:00 +0100`. The weekday must be right. The `channel` contains
  `language` and an `atom:link` with `rel="self"`.
- `sitemap.xml`: one for all languages, with every generated page including overview, archive and
  author pages, but without redirects. `<loc>` is the URL of the page, `<lastmod>` is the `date` of the newest entry in
  `changes`, otherwise `displayPublished`, for overview, archive and author pages the latest one of the articles they list. Leave out pages with `robotsIndex: noindex` and pages whose `canonical` is
  a different address.
  With `sitemapSplit`, it is a `<sitemapindex>` naming the parts described in [archives.md](../../skills/create-page/references/archives.md), each with the latest `<lastmod>` of its entries. All of them have the comment from above.
- `style.css`: copy of `design/style.css`.
- `embeds.js`: copy of `design/embeds.js`, only if a page has an overlay.
- `media/`: the images in use in the sizes described in [IMAGES.md](IMAGES.md), without the `.json` files.
- `robots.txt`: allows everything and names the address of the sitemap.
- The error page, only if `errorPage` of the backend module names a file: from `design/page.html` in the primary language, with `<h1>` and the text `notFound`, `<p class="abstract">` with `notFoundText`, and a link to
  the start page with the text `home`. The server delivers it at any address, so all links, images and files on it begin with the path of `baseUrl`, normally `/`, instead of being relative. `{{robots}}` is `noindex, follow`, `{{seo_description}}` is `notFoundText`.
  `{{canonical}}` with its line, `{{alternates}}`, `{{social}}`, `{{structured_data}}` and `{{breadcrumb}}` are left out. It is not in the sitemap.

If `www-public/` contains files that no longer have a source, name them and remove them only after
confirmation.
