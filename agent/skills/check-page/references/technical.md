# Technical checklist

These checks apply to every website. The render module adds the checks for its output.

## Website

- [ ] `format-version`: `formatVersion` in `site.json` is not higher than 1, the version this plugin supports
- [ ] `settings`: `site.json` has all required fields and `render` names an existing render module,
      `store` an existing store module and `backend` an existing backend module (in `config/backend/` or the plugin) that supports the `urlStyle`
- [ ] `routing`: `routing` names an existing routing module (in `config/routing/` or the plugin), whose `delivery` fits `serverFiles` of the backend module. If `routing` is missing, report a note and refer to the `setup` skill
- [ ] `primary-language`: `defaultLanguage` is one of the `languages`, its `index.md` is published, and `rootPage` is `primary`, `copy` or `redirect`, if present. With `redirect`, report a note: there is no content at `/`
- [ ] `country-versions`: Every `fallback` names the default version of the same language, and every country version has a `label`. `notShownIn` is only in the default version and names its country versions. Report a note if versions of one language have no
      default version, if search engines do not know the country, or if a domain only has a start page shown from the default version, see [country-versions.md](../../create-page/references/country-versions.md)
- [ ] `domains`: Every entry in `domains` is valid as described in [domains.md](../../create-page/references/domains.md), and every language is at one domain. Report a note if the backend or the routing module cannot implement it
- [ ] `routing-notices`: `routingNotices` is `always` or `once`, if present
- [ ] `plugin-version`: `pluginVersion` is the version of the plugin. If not, report a note and refer to the `setup` skill
- [ ] `language-directories`: Every page is in the directory of a language listed in `site.json`
- [ ] `language-complete`: Every language, country versions together with their default version, has an `index.md` and all `strings` the render module needs
- [ ] `navigation`: Every `navigation` entry points to a published page, to a category, tag or author with a page, or to the archive of the whole website if there is one

Pages existing in only one language are not an error.

## Metadata

- [ ] `fields`: All required fields are present, there are no unknown fields outside `custom`
- [ ] `ids`: Every `id` is unique across all languages and has the right format
- [ ] `references`: Authors exist in `data/authors/`, categories in `data/categories.json`, tags in `data/tags.json`
- [ ] `primary-category`: Every article has a `primaryCategory`, which is not repeated in `categories`. `defaultCategory` exists
- [ ] `category-texts`: Category ids are unique within the tree. Categories and tags have a `label` and a `slug` in every
      language
- [ ] `values`: `status`, `type`, `robotsIndex` and `robotsFollow` have an allowed value, `canonical` is a full URL
- [ ] `times`: All times are valid ISO 8601 with time and offset, and the offset fits the `timeZone` of the website
- [ ] `time-zone`: `timeZone` is a valid IANA name, `showTime` is `true` or `false`
- [ ] `time-order`: Compared as points in time, `firstPublished` is not after `lastModified`, `displayPublished` not after
      any date in `changes`, and none of them is in the future
- [ ] `publish-at`: `publishAt` is only in unpublished pages and articles
- [ ] `planned`: Every file in `data/planned/` belongs to a published page with the same path. It is `unpublished` and has `publishAt` and `basedOn`, which is the `lastModified` of the public version. Id, type, slug, primary category, language group and publication dates are the same.
      With synchronized language versions, all have one with the same `publishAt`. As if it were already public, it fulfils the other items of this list
- [ ] `publish-due`: Content whose `publishAt` has passed is a note. Publishing it is the job of the `publish-later` skill
- [ ] `changes`: Entries in `changes` have `date`, a `type` of `update` or `correction` and `note`, newest first. The newest
      `version` in them is the `version` of the page
- [ ] `sources`: Every entry in `sources` has a `title` and a `url` or `publisher`, only known fields and no duplicates. `accessed` is not in the future
- [ ] `online-sources`: Links in `sources` respond. Without network access, list them under "Not checked"
- [ ] `editors`: `config/editors.json`, if present, has only known fields, every `author` exists, and nothing from it is in the output
- [ ] `own-modules`: Every module in `config/backend/` states all requirements from `${CLAUDE_PLUGIN_ROOT}/backend/DEVELOP.md`, and every module in `config/routing/`
      all capabilities from `${CLAUDE_PLUGIN_ROOT}/routing/README.md`. If the plugin has a module with the same name, report a note and refer to the `setup` skill
- [ ] `site.json` and `config/` contain no passwords, keys or tokens
- [ ] `recheck`: `recheck` is a point in time or a period like `P6M`. `recheckFrom` is present exactly with a period on content that was published before, and is not in
      the future
- [ ] `archive-settings`: `overviewArchive`, `siteArchive`, `overviewLimit` and `sitemapSplit` have possible values that fit together, and `siteArchive` has an `archivePath` in every language. Overviews with more than 20 articles and no decision by the user are a note
- [ ] `embeds`: HTML, CSS or JavaScript in the text of a page or block, other than as an example, is confirmed in `embeds` with its kinds and hosts. No link runs a script
- [ ] `embed-overlay`: `embedOverlay`, if present, is `true` or `false`, and `embedOverviewPage` is a published page. Every host in the code of a text that gets an overlay has `service` and `privacyUrl` in `data/third-party.json`, and `loading` is `click`
- [ ] `third-party`: Every entry of `data/third-party.json` has all fields, and every host in `embeds` has an entry. Something `open` is a note
- [ ] `change-info`: `changeInfo` is `none`, `date`, `count` or `list`
- [ ] `external-links-setting`: `externalLinksNewTab`, if present, is `true` or `false`
- [ ] `author-pages-setting`: `authorPages`, if present, is `true` or `false`
- [ ] `lead-image`: The lead image is a JPEG, PNG or WebP file of at least 1200 × 800 pixels. Read the size from the
      file, not only from its description. Articles without a lead image are a note, unless there is a `defaultImage`. The same conditions apply to `defaultImage` in `site.json`
- [ ] `duplicate-titles`: No duplicate titles, `seoTitle` or `seoDescription` within a language
- [ ] `image-metadata`: Every image has a metadata file with `alt`, `credit`, `license`, `width` and `height`. `alt` and, if
      present, `title` and `description` have a text in every language in which the image is used. The `defaultImage` is used in all of them
- [ ] `image-info`: `imageInfo`, `leadImageShow` and `{show=…}` contain only allowed values, see
      [images.md](../../create-page/references/images.md)

## Language variants

How they work is described in [variants.md](../../create-page/references/variants.md).

- [ ] `variant-groups`: Every `variantGroup` has at least two pages and at most one per language
- [ ] `variant-synchronized`: `synchronized` is present exactly where `variantGroup` is, and the same in the whole group
- [ ] `variant-values`: In synchronized groups, `lastModified` and all properties that must have the same value are the same

## Addresses

How they are formed is described in
[addresses.md](../../create-page/references/addresses.md).

- [ ] `address-characters`: Slugs and paths consist only of lower-case letters, digits and hyphens
- [ ] `address-unique`: Every address exists only once across pages, categories, articles and tags, and nothing else uses
      `tagPath` or `authorPath`
- [ ] `redirects`: In `redirects.json`, no `from` is an address in use, every `to` is one, and there are no duplicates,
      chains or loops
- [ ] `redirect-status`: Every `status` in it is 301, 302, 307, 308 or 410. Entries with 410 have no `to`, all others have one
- [ ] `redirect-notices`: With `routingNotices` `always` or missing: rules the routing module implements only partly or not at all are named in one note, with what happens instead. They are not errors

## Authors

The rules are described in [authors.md](../../create-page/references/authors.md).

- [ ] `author-fields`: Every author has all required fields, only known ones, and unique slugs. `name` contains no title or position
- [ ] `author-texts`: Texts exist in every language in which the author has a page
- [ ] `author-references`: Ids in `authors`, `reviewedBy` and links with `author:` exist, `category` in `expertise` too
- [ ] `reviews`: `reviewedBy` and `reviewedAt` are both present or both missing. Nobody reviews their own article, and
      `reviewedAt` is not in the future
- [ ] `publisher`: `publisher` has all required fields, `aboutPage` is a published page
- [ ] `online-profiles`: Links in `profiles` and `credentials` respond. Without network access, list them under "Not checked"

## Reusable blocks

The rules are described in [block-format.md](../../blocks/references/block-format.md).

- [ ] `block-fields`: Every block has all required fields and none that are not allowed, and its `mode`, `use`, `placement` and `show` have allowed values
- [ ] `block-references`: Every reference names a published block in the language of the page. No block contains itself, not even through others
- [ ] `block-values`: Values have all required fields, no unknown ones, and fit their `type`. Placeholders in the text of a block are defined in `fields`
- [ ] `block-synchronized-pages`: Synchronized pages contain the same blocks in all languages, except those with `perLanguage: true`
- [ ] `block-generated`: `generated` blocks have content in the page, others have none
- [ ] `block-synchronized`: `synchronized` is present exactly if the block exists in several languages, and is the same in all of them. If `true`, the
      properties that must be the same are the same
- [ ] `block-categories`: Ids in `blockCategories` exist in `data/block-categories.json`, and every entry there has a `label` in every language
- [ ] `link-rel`: `{rel=…}` contains only `sponsored`, `nofollow` or `ugc`

A block used nowhere, or missing in a language of the website, is not an error.

## Design

- [ ] Header, navigation, footer and the width of the page are the same on all pages, including the start page, pages with a layout of their own and the error page. Only the marking
      of the current page and the links of the page itself differ, such as those to other languages. Look at the CSS too: a class on `<body>` or a rule for one template can change the frame. Exceptions the user wants are in `config/rules.md`

## Customizations

Only if the website has a `config/` directory.

- [ ] `custom-fields`: `fields.json` is valid JSON, every field has a known `type` and a `label` in every language
- [ ] `custom-required`: Published content has a value for every required field that applies to it
- [ ] `custom-values`: Values match the `type` and the allowed `values`
- [ ] `custom-names`: Every name under `custom` is defined in `fields.json` and applies to this type of page
- [ ] `design-fields`: Custom placeholders in `design/` refer to defined fields
- [ ] `templates`: Every `template` of a page and every layout in `config/layouts.json` has its template in `design/`
- [ ] `layouts`: `config/layouts.json`, if present, is valid as described in [layouts.md](../../render/references/layouts.md), and all values in its rules exist. Report a note for layouts
      no page has, and for articles whose layout shows no author or no date
- [ ] `layout-choice`: With `config/layouts.json`, exactly one layout results for every page, and at most one result of `overviews` for every overview. Otherwise, the user has to decide, never you
- [ ] `editorial`: In `config/editorial/`, every file is in a place described in [rulebook.md](../../editorial/references/rulebook.md) and not empty, `types.json` is valid, and every `textType` is defined there. Articles without one are a note if there are
      kinds of text
- [ ] `own-rules`: Every rule in `rules.md` is followed. Report violations with the rule. If a rule cannot be checked,
      list it under "Not checked"
- [ ] `own-rules-fixed`: No rule contradicts a fixed rule

## Links in the source

- [ ] `links`: Internal links and images point to existing files, including upper and lower case. Links with
      `category:`, `tag:` or `author:` point to one that has an overview page
- [ ] `links-unpublished`: No published page links to an unpublished one
- [ ] `online-links`: External links respond. Without network access, list them under "Not checked"
