# Settings of the website

Part of the [data format](data-format.md).

## `data/site.json`

| Field | Meaning |
| --- | --- |
| `name` | Name of the website |
| `baseUrl` | Address without a trailing slash, e.g. `https://example.com` |
| `domains` | Optional: further domains that lead to the website or show some of its languages, see [domains.md](domains.md) |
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
| `defaultImage` | Optional: file name from `data/media/`. Preview in social networks and image in the structured data for all pages without an image of their own, see [images.md](images.md) |
| `changeInfo` | What visitors see of `changes` by default: `none`, `date`, `count` or `list`, see [public-changes.md](public-changes.md). Default: `date` |
| `externalLinksNewTab` | `true` or `false`: whether links to other websites open in a new tab. Default: `true`, also if the field is missing |
| `authorPages` | `true` or `false`: whether authors have pages of their own, see [authors.md](authors.md). Default: `true`, also if the field is missing |
| `embedOverlay` | `true` or `false`: whether embeds from others are hidden behind an overlay until the visitor turns them on. `false` if something else takes care of it, such as a CMP, see [embedding.md](embedding.md). Default: `true`, also if the field is missing |
| `overviewArchive` | Whether long overviews get archive pages: `none`, `month` or `week`, see [archives.md](archives.md). Default: `none`, also if the field is missing |
| `siteArchive` | Whether there is an archive of all articles across the categories: `none`, `month` or `week`, see [archives.md](archives.md). Default: `none`, also if the field is missing |
| `overviewLimit` | How many of the newest articles an overview or author page lists: a number, or `all`. The user decides it, see [archives.md](archives.md) |
| `sitemapSplit` | Whether the sitemap is divided: `none`, `month` or `week`, see [archives.md](archives.md). Default: `none`, also if the field is missing |
| `defaultLanguage` | The primary language. Its start page is the content of the top level `/`, see `rootPage`. With several languages, the user decides it, never Claude |
| `rootPage` | What is at the top level `/`: `primary`, `copy` or `redirect`, see [addresses.md](addresses.md). Default: `primary`, also if the field is missing |
| `defaultCategory` | Id of the category for articles for which the user names none |
| `publisher` | Who is responsible for the website, see [authors.md](authors.md) |
| `languages` | One entry per language or country version. The key is a language tag in lower case, e.g. `en`, `de-at` or `pt-br` |

The language key is also the name of the subdirectory.
Each language has these fields:

| Field | Meaning |
| --- | --- |
| `label` | Name of the language in that language, e.g. `Deutsch` or `Deutsch (Österreich)` |
| `fallback` | Only for country versions: key of the default version, whose content is shown where this one has none. All other fields besides `label` are optional then, see [country-versions.md](country-versions.md) |
| `description` | One sentence about the website |
| `navigation` | List in display order. Each entry has a `label` and one of `page` (relative to `data/pages/<language>/`), `category`, `tag` or `author` (id), or `archive` with `true` for the archive of the whole website |
| `tagPath` | First part of the address of tags, e.g. `tags` |
| `authorPath` | First part of the address of author pages, e.g. `authors` |
| `archivePath` | Only with `siteArchive`: address of the archive of the whole website, e.g. `archive` |
| `aboutPage` | Optional: page introducing the publisher, relative to `data/pages/<language>/` |
| `embedOverviewPage` | Optional: page that always shows which embeds the visitor has turned on, such as the privacy policy, relative to `data/pages/<language>/`, see [embedding.md](embedding.md) |
| `strings` | Fixed texts for the output. The render module defines which ones. Every language needs all of them, those beginning with `archive` only with archive pages, see [archives.md](archives.md), those beginning with `embed` only with overlays, see [embedding.md](embedding.md) |
