# Technical checklist

These checks apply to every website. The render module adds the checks for its output.

## Website

- [ ] `formatVersion` in `site.json` is not higher than 1, the version this plugin supports
- [ ] `site.json` has all required fields and `render` names an existing render module,
      `store` an existing store module and `backend` an existing backend module (in `config/backend/` or the plugin) that supports the `urlStyle`
- [ ] `routing` names an existing routing module (in `config/routing/` or the plugin), whose `delivery` fits `serverFiles` of the backend module. If `routing` is missing, report a note and refer to the `setup` skill
- [ ] `defaultLanguage` is one of the `languages`, its `index.md` is published, and `rootPage` is `primary`, `copy` or `redirect`, if present. With `redirect`, report a note: there is no content at `/`
- [ ] `routingNotices` is `always` or `once`, if present
- [ ] `pluginVersion` is the version of the plugin. If not, report a note and refer to the `setup` skill
- [ ] Every page is in the directory of a language listed in `site.json`
- [ ] Every language has an `index.md` and all `strings` the render module needs
- [ ] Every `navigation` entry points to a published page, or to a category, tag or author with a page

Pages existing in only one language are not an error.

## Metadata

- [ ] All required fields are present, there are no unknown fields outside `custom`
- [ ] Every `id` is unique across all languages and has the right format
- [ ] Authors exist in `data/authors/`, categories in `data/categories.json`, tags in `data/tags.json`
- [ ] Every article has a `primaryCategory`, which is not repeated in `categories`. `defaultCategory` exists
- [ ] Category ids are unique within the tree. Categories and tags have a `label` and a `slug` in every
      language
- [ ] `status`, `type`, `robotsIndex` and `robotsFollow` have an allowed value, `canonical` is a full URL
- [ ] All times are valid ISO 8601 with time and offset, and the offset fits the `timeZone` of the website
- [ ] `timeZone` is a valid IANA name, `showTime` is `true` or `false`
- [ ] Compared as points in time, `firstPublished` is not after `lastModified`, `displayPublished` not after
      any date in `changes`, and none of them is in the future
- [ ] Entries in `changes` have `date`, a `type` of `update` or `correction` and `note`, newest first. The newest
      `version` in them is the `version` of the page
- [ ] Every entry in `sources` has a `title` and a `url` or `publisher`, only known fields and no duplicates. `accessed` is not in the future
- [ ] Links in `sources` respond. Without network access, list them under "Not checked"
- [ ] `config/editors.json`, if present, has only known fields, every `author` exists, and nothing from it is in the output
- [ ] Every module in `config/backend/` states all requirements from `${CLAUDE_PLUGIN_ROOT}/backend/DEVELOP.md`, and every module in `config/routing/`
      all capabilities from `${CLAUDE_PLUGIN_ROOT}/routing/README.md`. If the plugin has a module with the same name, report a note and refer to the `setup` skill
- [ ] `site.json` and `config/` contain no passwords, keys or tokens
- [ ] `recheck` is a point in time or a period like `P6M`. `recheckFrom` is present exactly with a period on content that was published before, and is not in
      the future
- [ ] `changeInfo` is `none`, `date`, `count` or `list`
- [ ] `externalLinksNewTab`, if present, is `true` or `false`
- [ ] The lead image is a JPEG, PNG or WebP file of at least 1200 × 800 pixels. Read the size from the
      file, not only from its description. Articles without a lead image are a note
- [ ] No duplicate titles, `seoTitle` or `seoDescription` within a language
- [ ] Every image has a metadata file with `alt`, `credit`, `license`, `width` and `height`. `alt` and, if
      present, `title` and `description` have a text in every language in which the image is used
- [ ] `imageInfo`, `leadImageShow` and `{show=…}` contain only allowed values, see
      [images.md](../../create-page/references/images.md)

## Language variants

How they work is described in [variants.md](../../create-page/references/variants.md).

- [ ] Every `variantGroup` has at least two pages and at most one per language
- [ ] `synchronized` is present exactly where `variantGroup` is, and the same in the whole group
- [ ] In synchronized groups, `lastModified` and all properties that must have the same value are the same

## Addresses

How they are formed is described in
[addresses.md](../../create-page/references/addresses.md).

- [ ] Slugs and paths consist only of lower-case letters, digits and hyphens
- [ ] Every address exists only once across pages, categories, articles and tags, and nothing else uses
      `tagPath` or `authorPath`
- [ ] In `redirects.json`, no `from` is an address in use, every `to` is one, and there are no duplicates,
      chains or loops
- [ ] Every `status` in it is 301, 302, 307, 308 or 410. Entries with 410 have no `to`, all others have one
- [ ] With `routingNotices` `always` or missing: rules the routing module implements only partly or not at all are named in one note, with what happens instead. They are not errors

## Authors

The rules are described in [authors.md](../../create-page/references/authors.md).

- [ ] Every author has all required fields, only known ones, and unique slugs. `name` contains no title or position
- [ ] Texts exist in every language in which the author has a page
- [ ] Ids in `authors`, `reviewedBy` and links with `author:` exist, `category` in `expertise` too
- [ ] `reviewedBy` and `reviewedAt` are both present or both missing. Nobody reviews their own article, and
      `reviewedAt` is not in the future
- [ ] `publisher` has all required fields, `aboutPage` is a published page
- [ ] Links in `profiles` and `credentials` respond. Without network access, list them under "Not checked"

## Reusable blocks

The rules are described in [block-format.md](../../blocks/references/block-format.md).

- [ ] Every block has all required fields and none that are not allowed, and its `mode`, `use`, `placement` and `show` have allowed values
- [ ] Every reference names a published block in the language of the page. No block contains itself, not even through others
- [ ] Values have all required fields, no unknown ones, and fit their `type`. Placeholders in the text of a block are defined in `fields`
- [ ] Synchronized pages contain the same blocks in all languages, except those with `perLanguage: true`
- [ ] `generated` blocks have content in the page, others have none
- [ ] `synchronized` is present exactly if the block exists in several languages, and is the same in all of them. If `true`, the
      properties that must be the same are the same
- [ ] Ids in `blockCategories` exist in `data/block-categories.json`, and every entry there has a `label` in every language
- [ ] `{rel=…}` contains only `sponsored`, `nofollow` or `ugc`

A block used nowhere, or missing in a language of the website, is not an error.

## Customizations

Only if the website has a `config/` directory.

- [ ] `fields.json` is valid JSON, every field has a known `type` and a `label` in every language
- [ ] Published content has a value for every required field that applies to it
- [ ] Values match the `type` and the allowed `values`
- [ ] Every name under `custom` is defined in `fields.json` and applies to this type of page
- [ ] Custom placeholders in `design/` refer to defined fields
- [ ] Every `template` of a page exists in `design/`
- [ ] Every rule in `rules.md` is followed. Report violations with the rule. If a rule cannot be checked,
      list it under "Not checked"
- [ ] No rule contradicts a fixed rule

## Links in the source

- [ ] Internal links and images point to existing files, including upper and lower case. Links with
      `category:`, `tag:` or `author:` point to one that has an overview page
- [ ] No published page links to an unpublished one
- [ ] External links respond. Without network access, list them under "Not checked"
