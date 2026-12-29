# Data format

These are the base fields. A website can define more in `config/fields.json`. Their values are always
under `custom` in pages, authors and media. Do not add any other fields.

All files are UTF-8. Points in time always have the ISO 8601 form `YYYY-MM-DDThh:mm:ss±hh:mm`, for
example `2026-12-24T15:26:00+01:00`: with a time and an offset from UTC (`Z` is allowed for UTC), never a
date alone.

## `data/site.json`

| Field | Meaning |
| --- | --- |
| `name` | Name of the website |
| `baseUrl` | Address without a trailing slash, e.g. `https://example.com` |
| `formatVersion` | Version of this data format, currently `1`. Never change it by hand |
| `pluginVersion` | Version of the plugin with which the website was last brought in line. Set by the `setup` skill |
| `render` | Name of the render module, e.g. `pure-static-html` or `astro` |
| `store` | Name of the store module, which keeps the history, e.g. `files` |
| `backend` | Name of the backend module, which brings the website online, e.g. `manual`. From `config/backend/` or the plugin |
| `backendSettings` | Optional: settings of the backend module. Never passwords or keys |
| `routing` | Name of the routing module, which makes redirects and statuses such as 410 take effect, e.g. `pages`. From `config/routing/` or the plugin |
| `routingSettings` | Optional: settings of the routing module. Never passwords or keys |
| `routingNotices` | `always` or `once`: how often Claude says that a rule for an address does not take effect, see [routing modules](../../../routing/README.md). Default: `always`, also if the field is missing |
| `urlStyle` | `directory` or `file`, see [addresses.md](addresses.md) |
| `timeZone` | Time zone of the website as an IANA name, e.g. `Europe/Berlin` |
| `showTime` | `true` or `false`: whether visible dates include the time. Default: `false` |
| `imageInfo` | Which metadata of images is visible by default, see [images.md](images.md) |
| `changeInfo` | What visitors see of `changes` by default: `none`, `date`, `count` or `list`, see below. Default: `date` |
| `externalLinksNewTab` | `true` or `false`: whether links to other websites open in a new tab. Default: `true`, also if the field is missing |
| `defaultLanguage` | The primary language. Its start page is the content of the top level `/`, see `rootPage`. With several languages, the user decides it, never Claude |
| `rootPage` | What is at the top level `/`: `primary`, `copy` or `redirect`, see [addresses.md](addresses.md). Default: `primary`, also if the field is missing |
| `defaultCategory` | Id of the category for articles for which the user names none |
| `publisher` | Who is responsible for the website, see [authors.md](authors.md) |
| `languages` | One entry per language. The key is a language tag in lower case, e.g. `en` or `pt-br` |

The language key is also the name of the subdirectory.
Each language has these fields:

| Field | Meaning |
| --- | --- |
| `label` | Name of the language in that language, e.g. `Deutsch` |
| `description` | One sentence about the website |
| `navigation` | List in display order. Each entry has a `label` and one of `page` (relative to `data/pages/<language>/`), `category`, `tag` or `author` (id) |
| `tagPath` | First part of the address of tags, e.g. `tags` |
| `authorPath` | First part of the address of author pages, e.g. `authors` |
| `aboutPage` | Optional: page introducing the publisher, relative to `data/pages/<language>/` |
| `strings` | Fixed texts for the output. The render module defines which ones. Every language needs all of them |

## `data/authors/<id>.json`

Profiles of the authors, described in [authors.md](authors.md).

## `data/pages/<language>/<path>.md`

Every page is in a language directory, even if the website has only one language.

File names: lower-case letters, digits and hyphens. Transcribe other characters (`ueber-uns.md`).
Names may differ between languages. How addresses are formed, and what to do when they change, is
described in [addresses.md](addresses.md).

There are two types: an `article` has authors and dates and is listed, for example in feeds. A `page`
is everything else, such as the start page or a legal notice. Both use the same fields:

| Field | Article | Page | Meaning |
| --- | --- | --- | --- |
| `id` | required | required | Unique id, see below |
| `type` | required | required | `article` or `page` |
| `title` | required | required | Headline, also the main heading |
| `slug` | required | – | Last part of the address, in the same characters as file names |
| `abstract` | required | optional | Short summary, shown before the text |
| `authors` | required | optional | List of ids from `data/authors/`, in display order |
| `reviewedBy` | optional | – | List of ids from `data/authors/`: experts who checked the content, see [authors.md](authors.md) |
| `reviewedAt` | with `reviewedBy` | – | Time of the review, shown to the public |
| `searchIntent` | optional | – | The question or task of a reader the article answers, in one sentence. Internal, never in the output |
| `sources` | optional | optional | What the statements are based on, see below |
| `recheck` | optional | optional | When to check again whether the content is current: a point in time or a period, see below. Internal |
| `recheckFrom` | with a period | with a period | Time at which the period starts. Internal |
| `recheckNote` | optional | optional | What to look at, in one sentence. Internal |
| `status` | required | required | `published` or `unpublished`. Unpublished content is not generated |
| `version` | required | optional | Version set by the user, as text, e.g. `"1.0"` |
| `lastModified` | required | required | Actual time of the last change. Internal |
| `changes` | optional | optional | Changes shown to the public, see below |
| `changeInfo` | optional | optional | Replaces `changeInfo` of the website for this page |
| `firstPublished` | if published | if published | Actual time of the first publication. Internal |
| `displayPublished` | if published | if published | Publication time shown to the public |
| `seoTitle` | optional | optional | Title for search engines. Default: `title` |
| `seoDescription` | optional | required | Description for search engines, about 50 to 160 characters. Default: `abstract` |
| `canonical` | optional | optional | Full canonical URL, if it is not the page's own address |
| `robotsIndex` | optional | optional | `index` or `noindex`: whether search engines may list the page. Default: `index` |
| `robotsFollow` | optional | optional | `follow` or `nofollow`: whether search engines should follow the links on the page. Default: `follow` |
| `primaryCategory` | required | – | Id from `data/categories.json`. Determines the address and the breadcrumb |
| `categories` | optional | – | List of ids of further categories, without the primary one |
| `tags` | optional | – | List of ids from `data/tags.json` |
| `hashtags` | optional | – | List of freely chosen words, without `#` and spaces |
| `variantGroup` | with variants | with variants | Connects the language versions, see [variants.md](variants.md) |
| `synchronized` | with variants | with variants | `true` or `false`: whether changes apply to all language versions |
| `leadImage` | optional | optional | File name from `data/media/`, see below |
| `leadImageShow` | optional | optional | Which metadata of the lead image is visible, see [images.md](images.md) |
| `blocksDeclined` | optional | optional | List of names of reusable blocks the user does not want on this page |
| `template` | optional | optional | Name of a template in `design/` this page uses instead of the normal one, such as `product`. In lower-case letters, digits and hyphens. The render module describes where it is |
| `custom` | optional | optional | Values of the fields defined in `config/fields.json` |

Write lists in square brackets: `tags: [html, markdown]`. Leave out optional fields without a value.

### Id

The id is the creation date and a running number: `20261224-1`, then `20261224-2` and so on. It is
unique across all languages and types, including blocks. It never changes, even if the title, path or language changes,
and is never used again after a page was removed.

### Dates and version

- Read the current time from the system, for example with `date -Iseconds` or `Get-Date -Format o`. Never
  guess it. If that is not possible, ask the user.
- Write times with the offset that applies in the `timeZone` of the website at that moment, including
  daylight saving time.
- If the user names a date without a time, use `00:00:00`. If it is today, use the current time.
- `lastModified` is set to the current time with every change to the file.
- `firstPublished` is set once, when the content is published for the first time. It never changes
  afterwards, even if the content is unpublished for a while.
- `displayPublished` is the same as `firstPublished` unless the user wants a different date.
- `version` changes only when the user asks for it.

Only `displayPublished` and the dates in `changes` may appear in the output. The two internal dates stay in the source.

`showTime` changes only what visitors see. The source always contains the time, and machine-readable
output such as feeds always contains the full value.

### Changes shown to the public

Every change is recorded internally by the store module. Whether visitors learn about it is an editorial
decision, and `changes` contains only what the user has decided to show:

| Change | Example | Entry |
| --- | --- | --- |
| Silent | Spelling, formatting, a better wording | none |
| `update` | A new section, newer figures | yes, if the user wants it |
| `correction` | A statement was wrong | recommended, because silent corrections cost trust |

```yaml
changes:
  - date: 2026-12-25T14:00:00+01:00
    type: correction
    version: "1.1"
    note: "The year of publication was wrong."
```

- Newest entry first. `date`, `type` and `note` are required.
- `date` is the time of the change, not before `displayPublished`. There are no entries for changes before
  the first publication.
- `note` says in one sentence, in the language of the page, what is different for the reader. A correction names what was wrong.
- `version` only if the user assigned a new one. It is then also the `version` of the page.
- Do not remove or rewrite entries unasked.

`changeInfo` determines what is visible: nothing (`none`), the date of the newest entry (`date`), date and number
of entries (`count`), or in addition all entries (`list`). The number counts the entries, never the internal changes. For search
engines and the sitemap, the date of the newest entry is the time of the last change, whatever `changeInfo` says.

### Recheck

Content can become outdated. `recheck` says when to look at it again:

```yaml
recheck: 2027-03-01T00:00:00+01:00
recheckNote: "Prices for 2027"
```

```yaml
recheck: P6M
recheckFrom: 2026-12-25T14:00:00+01:00
```

- **Point in time:** due once, at that time.
- **Period:** an ISO 8601 duration of whole years, months, weeks or days, e.g. `P1Y`, `P6M`, `P2W`, `P90D`. It is due when the period has passed since `recheckFrom`, and starts
  again with every finished check.
- Months and years are calendar months and years at the same local time in the `timeZone` of the website. If the day does not exist, the last day of the month counts: `P6M` from
  August 31 ends on February 28 or 29.
- `recheckFrom` is missing as long as the content was never published. It is set to `firstPublished` with the first publication.
- Ordinary changes do not affect these fields. Only the `recheck` skill moves them, after a check or if the user wants it.

They are never in the output and do not change any date shown to the public.

### Sources

```yaml
sources:
  - title: "CommonMark Spec"
    url: "https://spec.commonmark.org/0.31.2/"
    author: "John MacFarlane"
    year: 2024
    accessed: 2026-12-25T14:00:00+01:00
```

- Only `title` is required, and `url` or `publisher`, so that the source can be found. Leave out what is unknown.
- `title` is in the original language. `author` is one text, several names are separated by commas. `year` is the year of publication.
- `accessed` is the time at which the source was last opened and supported the statement. Set it only if this really happened.
- The order is that of the text or of importance. Every source appears once. The list is shown to readers.

### Lead image

The lead image is used by search engines and social networks and is shown with the article. It must be
at least 1200 × 800 pixels and a JPEG, PNG or WebP file, because social networks do not show SVG. The
website may display it smaller. Never enlarge a smaller image to reach the size. Ask for a larger
one instead.

### Text

Put values containing a colon in quotation marks. The text starts with a paragraph or `##`, never
with `#`. Internal links point to the `.md` file, relative to the current file, or to an overview page
by its id: `[Web](category:web)`, `[HTML](tag:html)`, `[Jane Doe](author:jane-doe)`. Images are
relative as well, e.g. `![](../../media/image.svg)` in `data/pages/en/`. The alternative text stays
empty there, because it comes from the metadata of the image. `{show=…}` after an image determines which
metadata is visible.

Mark links for which the operator gets something in return, such as affiliate links or paid links, with
`[Product](https://example.org/){rel=sponsored}`. Other values are `nofollow` and `ugc` (written by visitors), several of them separated by commas.
If a link looks like an affiliate link but is not marked, ask. Never remove a mark unasked.

`{{block:name}}` inserts a reusable block, see
[block-format.md](../../blocks/references/block-format.md). Blocks are in `data/blocks/<language>/`, their categories in `data/block-categories.json`.

## `data/categories.json`

Categories are hierarchical and predefined. The key is the id, unique within the whole tree, in lower-case
letters, digits and hyphens. `label` and `slug` have one text per language. `slug` is the part of the
address and unique among its siblings. `description` (one text per language, shown on the overview
page and used for search engines) and `children` are optional:

```json
{
  "web": {
    "label": { "en": "Web", "de": "Web" },
    "slug": { "en": "web", "de": "web" },
    "description": { "en": "Everything about websites.", "de": "Alles über Webseiten." },
    "children": {
      "accessibility": {
        "label": { "en": "Accessibility", "de": "Barrierefreiheit" },
        "slug": { "en": "accessibility", "de": "barrierefreiheit" }
      }
    }
  }
}
```

An article has exactly one primary category and can belong to further ones. If the user names none, use
`defaultCategory`. If the user names several, the first one is the primary one unless the user says
otherwise. Name only the most specific one of a branch, because it
includes its parents.

## `data/tags.json`

Tags are predefined too, but have no hierarchy. `label`, `slug` and `description` work like those of
categories:

```json
{
  "html": {
    "label": { "en": "HTML", "de": "HTML" },
    "slug": { "en": "html", "de": "html" }
  }
}
```

Never use a category or tag that is not defined, and never define one without asking. Hashtags
need no definition. `tags.json` is optional as long as no article uses tags.

## `data/media/`

Images, their metadata, and which of it is shown are described in [images.md](images.md).
