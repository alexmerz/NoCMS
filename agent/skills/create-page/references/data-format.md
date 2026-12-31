# Data format

These are the base fields. A website can define more in `config/fields.json`. Their values are always
under `custom` in pages, authors and media. Do not add any other fields.

All files are UTF-8. Points in time always have the ISO 8601 form `YYYY-MM-DDThh:mm:ss±hh:mm`, for
example `2026-12-24T15:26:00+01:00`: with a time and an offset from UTC (`Z` is allowed for UTC), never a
date alone.

## Read only when needed

| For | Read |
| --- | --- |
| Settings, languages and navigation in `data/site.json` | [site-settings.md](site-settings.md) |
| `sources` of a page | [sources.md](sources.md) |
| `changes`, what visitors see of changes | [public-changes.md](public-changes.md) |
| `recheck`, `recheckFrom`, `recheckNote` | [recheck.md](recheck.md) |
| HTML, CSS or JavaScript in a text (`embeds`), anything loaded from other servers, `data/third-party.json` | [embedding.md](embedding.md) |
| Defining or changing categories and tags | [categories-tags.md](categories-tags.md) |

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
| `sources` | optional | optional | What the statements are based on, see [sources.md](sources.md) |
| `recheck` | optional | optional | When to check again whether the content is current: a point in time or a period, see [recheck.md](recheck.md). Internal |
| `recheckFrom` | with a period | with a period | Time at which the period starts. Internal |
| `recheckNote` | optional | optional | What to look at, in one sentence. Internal |
| `status` | required | required | `published` or `unpublished`. Unpublished content is not generated |
| `publishAt` | while unpublished | while unpublished | Optional. When the content should be published, see the `publish-later` skill. It does nothing by itself. Internal |
| `basedOn` | while unpublished | while unpublished | Only in `data/planned/`: `lastModified` of the public version. Internal |
| `version` | required | optional | Version set by the user, as text, e.g. `"1.0"` |
| `lastModified` | required | required | Actual time of the last change. Internal |
| `changes` | optional | optional | Changes shown to the public, see [public-changes.md](public-changes.md) |
| `changeInfo` | optional | optional | Replaces `changeInfo` of the website for this page |
| `firstPublished` | if published | if published | Actual time of the first publication. Internal |
| `displayPublished` | if published | if published | Publication time shown to the public |
| `seoTitle` | optional | optional | Title for search engines. Default: `title` |
| `seoDescription` | optional | required | Description for search engines, about 50 to 160 characters. Default: `abstract` |
| `canonical` | optional | optional | Full canonical URL, if it is not the page's own address |
| `notShownIn` | optional | optional | Only in the default version of a language: country versions that do not show this page, e.g. `[de-ch]`, see [country-versions.md](country-versions.md) |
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
| `textType` | optional | optional | Kind of text, such as `news`: an id from `config/editorial/types.json`, see [rulebook.md](../../editorial/references/rulebook.md). Decides which rules for texts apply. Internal, never in the output |
| `embeds` | with code in the text | with code in the text | Confirmed HTML, CSS or JavaScript, see [embedding.md](embedding.md). Internal |
| `template` | optional | optional | Name of the layout of this single page, such as `product`, whatever the rules in `config/layouts.json` say. Only if the user wants it, see [layouts.md](../../render/references/layouts.md). Without that file, the name of a template in `design/` |
| `custom` | optional | optional | Values of the fields defined in `config/fields.json` |

Write lists in square brackets: `tags: [html, markdown]`. Leave out optional fields without a value.

`data/planned/<language>/<path>.md` has the same format. It is a changed version of the public page with the same path, which replaces it at `publishAt`, see the `publish-later` skill. It is not generated.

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

Only `displayPublished` and the dates in `changes` may appear in the output. The internal dates stay in the source.

`showTime` changes only what visitors see. The source always contains the time, and machine-readable
output such as feeds always contains the full value.

### Lead image

The lead image is used by search engines and social networks and is shown with the article. It must be
at least 1200 × 800 pixels and a JPEG, PNG or WebP file, because social networks do not show SVG. The
website may display it smaller. Never enlarge a smaller image to reach the size. Ask for a larger
one instead. For pages without one, `defaultImage` in `data/site.json` can name an image for the whole website, see [images.md](images.md).

### Text

Only Markdown. HTML, CSS and JavaScript only if the user expressly asks for it and confirms it, see [embedding.md](embedding.md).

Put values containing a colon in quotation marks. The text starts with a paragraph or `##`, never
with `#`. Internal links point to the `.md` file, relative to the current file, or to an overview page
by its id: `[Web](category:web)`, `[HTML](tag:html)`, `[Jane Doe](author:jane-doe)`. The archive of the whole website is `[All articles](archive:all)`. Images are
relative as well, e.g. `![](../../media/image.svg)` in `data/pages/en/`. The alternative text stays
empty there, because it comes from the metadata of the image. `{show=…}` after an image determines which
metadata is visible.

Mark links for which the operator gets something in return, such as affiliate links or paid links, with
`[Product](https://example.org/){rel=sponsored}`. Other values are `nofollow` and `ugc` (written by visitors), several of them separated by commas.
If a link looks like an affiliate link but is not marked, ask. Never remove a mark unasked.

`{{block:name}}` inserts a reusable block, see
[block-format.md](../../blocks/references/block-format.md). Blocks are in `data/blocks/<language>/`, their categories in `data/block-categories.json`.

## Categories and tags

An article has exactly one primary category and can belong to further ones. If the user names none, use
`defaultCategory`. If the user names several, the first one is the primary one unless the user says
otherwise. Name only the most specific one of a branch, because it
includes its parents.

Never use a category or tag that is not defined, and never define one without asking. Hashtags
need no definition. `tags.json` is optional as long as no article uses tags.

The files `data/categories.json` and `data/tags.json` are described in [categories-tags.md](categories-tags.md). Read it only to change them.

## `data/media/`

Images, their metadata, and which of it is shown are described in [images.md](images.md).
