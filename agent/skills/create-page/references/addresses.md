# Addresses

Every page has a logical address. It follows from the data alone and has no file extension, so it
stays the same with every render module. The render module turns it into files and public URLs.

| Content | Logical address | Example |
| --- | --- | --- |
| Start page of a language | `<language>` | `en` |
| Page | `<language>/<path>` | `en/about` |
| Category | `<language>/<slugs of the parents>/<slug>` | `en/web/static-websites` |
| Article | address of its `primaryCategory` + `/<slug>` | `en/web/static-websites/how-a-page-is-made` |
| Tag | `<language>/<tagPath>/<slug>` | `en/tags/html` |
| Author | `<language>/<authorPath>/<slug>` | `en/authors/jane-doe` |

- The address of a page is its path below `data/pages/`, without `.md`. `index.md` stands for its directory.
- The directory of an article in `data/pages/` does not matter for its address.
- Only `primaryCategory` counts for the address of an article. In its other categories it is listed, but
  never generated a second time.

## Overview pages

Categories and tags have an overview page in every language in which at least one published article
belongs to them. A category also contains the articles of its subcategories, each article once. There
are no overview pages for empty categories and tags, for hashtags, or for `tagPath` and
`authorPath` themselves. When authors have a page is described in [authors.md](authors.md).

## URL style

`urlStyle` in `data/site.json` applies to all addresses:

| Value | Public URL | Use |
| --- | --- | --- |
| `directory` | `/en/about/` | Default. Any other renderer can keep these URLs |
| `file` | `/en/about.html` | For servers that do not deliver an `index.html` in subdirectories |

The start page of a language is always `/<language>/`. Do not change `urlStyle` of a published website
without asking, because it changes every URL and needs redirects on the server. The backend module says which values the server supports.

## Unique addresses

Within a website, every address exists only once. Conflicts are possible between pages, categories,
articles, `tagPath` and `authorPath`, for example when an article has the same slug as a subcategory. Check this before
writing, and suggest a different slug.

## Changing addresses

The address of published content changes when

- an article gets another `slug` or `primaryCategory`,
- a category gets another slug or parent, which also affects its subcategories and all articles below,
- a tag or an author gets another slug, or `tagPath` or `authorPath` changes,
- the file of a page is moved or renamed.

In these cases:

1. List all affected published addresses, old and new, and ask for confirmation. If the user has
   already asked for exactly this change and only one address is affected, do it and name the address.
2. Add each one to `data/redirects.json`.
3. Generate the affected pages with the `render` skill. How the redirects are delivered depends on the backend module.

Content that was never published (no `firstPublished`) needs no redirect. If content is removed, do not
redirect to a page about something else. Ask whether there is a suitable replacement.

### `data/redirects.json`

A list of logical addresses, optional as long as there are no redirects:

```json
[
  { "from": "en/web/old-name", "to": "en/web/new-name" }
]
```

- `to` always points to the current address. If it changes again, update all entries pointing to it instead
  of building a chain.
- Remove an entry when its `from` address is used by content again.
- Otherwise keep the entries, because other websites may still link to the old address.
