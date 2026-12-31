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
| Archive of the whole website, only with `siteArchive` | `<language>/<archivePath>` | `en/archive` |

- The address of a page is its path below `data/pages/`, without `.md`. `index.md` stands for its directory.
- The directory of an article in `data/pages/` does not matter for its address.
- Only `primaryCategory` counts for the address of an article. In its other categories it is listed, but
  never generated a second time.

`<language>` is the key from `languages` in `data/site.json`. For a country version it contains the country, such as `de-at`. If one of them has a `fallback`, it also has pages without a source of its own. Read [country-versions.md](country-versions.md) then.

## Overview pages

Categories and tags have an overview page in every language in which at least one published article
belongs to them. A category also contains the articles of its subcategories, each article once. There
are no overview pages for empty categories and tags, for hashtags, or for `tagPath` and
`authorPath` themselves. When authors have a page is described in [authors.md](authors.md).

How many articles they list, and their archive pages by month or week, such as `/en/web/2026-12/`: [archives.md](archives.md).

## URL style

`urlStyle` in `data/site.json` applies to all addresses:

| Value | Public URL | Use |
| --- | --- | --- |
| `directory` | `/en/about/` | Default. Any other renderer can keep these URLs |
| `file` | `/en/about.html` | For servers that do not deliver an `index.html` in subdirectories |

The start page of a language is always at `/<language>/`, that of the primary language also at `/`, see below. Do not change `urlStyle` of a published website
without asking, because it changes every URL and needs redirects. The backend module says which values the server supports.

## The top level

The address `/` is the most important one of a website. **It always has content:** the start page of the primary language, `defaultLanguage` in `data/site.json`. The same page is also at `/<language>/`, so that the addresses
of a language stay complete. This applies to websites with one language as well. `rootPage` decides which of the two is the canonical URL:

| `rootPage` | At `/` | At `/<language>/` | URL and canonical of this start page |
| --- | --- | --- | --- |
| `primary` | The start page | The same page | `/` (default) |
| `copy` | The start page | The same page | `/<language>/` |
| `redirect` | Only a page forwarding to `/<language>/` | The start page | `/<language>/` |

- Use `copy` only if the user wants it. Use `redirect` only if the user has explicitly agreed that visitors and search engines find no content at `/`. Never suggest it, and never infer it from an older
  version of the website.
- A `canonical` in the start page itself takes precedence, on both pages.
- The logical address stays `<language>` in all cases, also in `data/redirects.json`. Links, the language selection, breadcrumbs, `hreflang`, the sitemap, feeds and metadata use the URL from the table.
- The start pages of the other languages are only at `/<language>/`.
- Changing `defaultLanguage` or `rootPage` changes what is at `/` and canonical URLs. Explain that and ask, and generate the whole website.

If `data/site.json` has `domains`, languages can be at domains of their own. Read [domains.md](domains.md) then.

## Unique addresses

Within a website, every address exists only once. Conflicts are possible between pages, categories,
articles, `tagPath`, `authorPath` and `archivePath`, for example when an article has the same slug as a subcategory. Check this before
writing, and suggest a different slug.

## Changing addresses

The address of published content changes when

- an article gets another `slug` or `primaryCategory`,
- a category gets another slug or parent, which also affects its subcategories and all articles below,
- a tag or an author gets another slug, or `tagPath`, `authorPath` or `archivePath` changes,
- the file of a page is moved or renamed,
- a language gets another key, see [country-versions.md](country-versions.md).

In these cases:

1. List all affected published addresses, old and new, and ask for confirmation. If the user has
   already asked for exactly this change and only one address is affected, do it and name the address.
2. Add each one to `data/redirects.json`.
3. Generate the affected pages with the `render` skill.
4. Report as described under "What takes effect".

Content that was never published (no `firstPublished`) needs no rule.

## Removing addresses

If published content is removed for good, visitors and search engines should learn what happened to its address. This applies to pages, articles, authors, and the overview pages of categories and tags.

1. Ask whether there is a suitable replacement, together with the question whether to remove it. Never redirect to a page about something else, nor to the start page only to have a target.
2. With a replacement, add a redirect. Without one, add a rule with the status 410. If the user does not want a rule, leave it out.
3. Existing rules that lead to the removed address get the replacement as `to`, or the status 410 instead.

No rule is added if content is only `unpublished`, or if an overview page is missing because it is empty at the moment. Both can come back.

## `data/redirects.json`

A list of rules for addresses that are no longer in use, optional as long as there are none. It says what visitors should get. How that is done is decided by the
[routing module](../../../routing/README.md).

```json
[
  { "from": "en/web/old-name", "to": "en/web/new-name" },
  { "from": "en/summer-sale", "to": "en/offers", "status": 302 },
  { "from": "en/web/removed", "status": 410 }
]
```

| Field | Meaning |
| --- | --- |
| `from` | The old logical address. Applies to exactly this address, not to those below it |
| `to` | The current logical address. Required for redirects, missing with 410 |
| `status` | Optional, a number. Default: `301` |

| `status` | Use it if |
| --- | --- |
| `301` | The content has moved for good |
| `302` | The address leads somewhere else for a while. Only if the user says that it is temporary |
| `307`, `308` | Like 302 and 301, but forms keep their data. Only if the user wants exactly this |
| `410` | The content was removed on purpose and has no replacement |

- **Always store the rule,** no matter whether the routing module can implement it. Never choose another status because of what the server can do.
- `to` always points to the current address. If it changes again, update all entries pointing to it instead
  of building a chain.
- Remove an entry when its `from` address is used by published content again.
- Otherwise keep the entries, because other websites may still link to the old address.

## What takes effect

Whenever a rule was added or changed, read the section "Capabilities" of the routing module, from `config/routing/<routing>/` in the website if it exists there, otherwise from
`${CLAUDE_PLUGIN_ROOT}/routing/<routing>/`. `${CLAUDE_PLUGIN_ROOT}/routing/README.md`, "Tell the user what works", describes when the report contains a notice that a rule takes effect only partly or not at all.
`routingNotices` in `data/site.json` decides this. Without a notice, still name the rule that was stored. It takes effect only after the next upload.
