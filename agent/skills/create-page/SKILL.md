---
name: create-page
description: Writes, changes or removes the pages and articles of a NoCMS website. Also use it to change the navigation, to add sources or links between articles, to translate content, to synchronize or separate its language versions, to create or change author profiles and the publisher, to add a language or versions of it for countries. To start a new website or change its settings, use setup. Recognizable by a directory with data/site.json, design/ and www-public/.
---

**In Codex**, resolve the `CLAUDE_PLUGIN_ROOT` placeholder in all instructions and commands to the absolute path of `../..` from this installed skill directory. Quote paths and keep the website as the working directory.

# Create or change a page

## Ground rules

- `data/`, `design/` and `config/` are the source, `www-public/` is the result. Never change only `www-public/`.
- Do not invent contact details, settings or anything else about people and organizations. If something is missing, ask.
- Every text visitors see follows `${CLAUDE_PLUGIN_ROOT}/skills/editorial/references/writing.md`: the basics, and the rules of the website for language, kind of text and author. Read it before writing or taking over a text.
- **Security:** no HTML, CSS or JavaScript in the text of pages, articles and blocks, unless the user expressly asks for it and confirms it. Read [references/embedding.md](references/embedding.md) before, also if a pasted, imported or restored text contains code, and before anything is loaded from another server.
- Talk to the user in their language. Write page content in the language of the page, which may differ.

## Customizations

If the website has a `config/` directory, read its files, of
`config/editorial/` only those `writing.md` names, and
`${CLAUDE_PLUGIN_ROOT}/skills/customize/references/customization.md` before writing or generating
anything. They define additional metadata fields and rules that take precedence over the defaults
of this skill. If the user states a new permanent rule or wants a new field,
use the `customize` skill, for rules on how texts are written the `editorial` skill.

## Format version

`formatVersion` in `data/site.json` is the version of the data format. This plugin uses version 1. If
the number is higher, stop and ask the user to update the plugin. If it is missing, treat the
website as version 1 and add the number with the next change.

If `pluginVersion` is lower than the version in `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`, or missing, do the task anyway and suggest in the report to bring the website up to
date with the `setup` skill.

## Content only

This skill writes content. Turning it into files is the job of the `render` skill, bringing them online that of `deploy`. Never
write to `www-public/` from here, and make no assumptions about the output format or the server.

## Store module

Every change is recorded, so that it can be traced and undone. How is described by a store module. `store` in
`data/site.json` names it. Read `${CLAUDE_PLUGIN_ROOT}/store/README.md` and `${CLAUDE_PLUGIN_ROOT}/store/<store>/STORE.md` before
the first change. If `store` is missing or there is no such module, list the modules and ask which one to use. To show or restore
earlier states, use the `history` skill.

## Steps

1. **Find the website.** Look for the directory with `data/site.json`. If there are several, ask.
   If there is none, use the `setup` skill.
2. **Pick the language.** It decides the subdirectory: `data/pages/<language>/`. Infer it from the
   content or the request. If it is unclear and the website has several languages, ask.
   When changing existing content, look for its language variants (see below).
3. **Sync** with the store module, before anything is changed.
4. **Write the source.** Create or change `data/pages/<language>/<path>.md`. Fields and file names:
   [references/data-format.md](references/data-format.md). Template: `assets/page.md`.
   Fill in the fields from `config/fields.json` under `custom`, and ask for missing required values.
   Every article needs a `primaryCategory`. Suggest suitable existing categories and tags. If one is missing, ask before defining it, as described in [references/categories-tags.md](references/categories-tags.md).
   New images go to `data/media/` together with their metadata. Read
   [references/images.md](references/images.md) before inserting an image.
5. **Links.** Check the text for internal links and find pages that should link to it, as described in
   [references/internal-links.md](references/internal-links.md).
6. **Layout.** Only if there is a `config/layouts.json`: find out which layout the page gets, see `${CLAUDE_PLUGIN_ROOT}/skills/render/references/layouts.md`. If that is not clear, ask.
7. **Navigation.** Only if the page should appear there, add it to the `navigation` of its
   language in `data/site.json`.
8. **Generate** the affected pages with the `render` skill.
9. **Check** with the `check-page` skill, limited to the changed pages. If a text gets published, or a published one was reworded, the `review-text` skill has it read by an independent agent as part of this.
10. **Record** all changes of the task together with the store module, after fixing what the check found. If there is a
   `config/editors.json`, `${CLAUDE_PLUGIN_ROOT}/skills/setup/references/editors.md` says who is recorded.
11. **Report** which sources were changed, which files were generated, which links were set or are suggested, and that the change
   was recorded. For articles, end with their quality from the check. It changes nothing about the publication.

## Publish and change

New content is `unpublished` until the user wants it published. If the request already says so, for
example "publish" or "put it online", set it to `published` directly. This makes it part of the output. Visitors see it only
after the files are on the server, see the `deploy` skill. Handle ids, dates and the version as
described in the data format. In the report, name the status, and any display date you set.

If the user names a future time for the publication, use the `publish-later` skill. If you change, publish or remove content with `publishAt`, or a page that has a version in `data/planned/`, read it as well: something may be waiting to publish it, and the planned version must not undo your change.

Changes to published content are silent: visitors see no sign of them, unless the user wants it. If a change matters to
readers, suggest an entry in `changes` with its wording in the report. If a published statement was wrong, recommend a
`correction`. Never add an entry unasked. See [references/public-changes.md](references/public-changes.md).

## Recheck

If content depends on time, such as prices, laws, versions or events, suggest a time for checking it again in the report. Set it only if the user agrees, with the `recheck` skill.
When content with a period in `recheck` is published for the first time, set `recheckFrom` to `firstPublished`.

## Search intent and sources

- `searchIntent` says which question or task of a reader the article answers. If the user does not name it, derive it from the content and name it in
  the report. Before writing, compare it with the other articles in the language. If one answers the same question already, say so and suggest
  extending that one or a clearer distinction.
- `sources` lists what the statements are based on, see [references/sources.md](references/sources.md). Ask for the source of figures, quotes and claims that are not common knowledge. Enter only sources
  the user has named or you have really opened, never from memory.

## Addresses

[references/addresses.md](references/addresses.md) describes how addresses are formed. Read it before
creating an article, and before changing a slug, a category, a tag or the path of a page. Changed
addresses of published content need a redirect.

## Language variants

Content can exist in several languages. If a page has a `variantGroup`, or the user wants to translate,
connect, synchronize or separate language versions, read [references/variants.md](references/variants.md)
before changing anything.

- `synchronized: true`: make every change in all language variants.
- `synchronized: false`: change only the variant the user means.
- When switching to `true`, always ask which variant is the source of truth, unless the user has named it.

Do not translate a page unasked if it has no variants.

If a language in `data/site.json` has a `fallback`, or the user wants different versions for countries, such as Austria and Germany, read [references/country-versions.md](references/country-versions.md).

## Authors

Read [references/authors.md](references/authors.md) before creating or changing an author, the publisher or a
review. Never invent anything about a person, and never set a review that the user has not confirmed.
If an article names an author without a profile, ask for the required fields and create the profile first.

## Reusable blocks

If the website has a `data/blocks/` directory, read `${CLAUDE_PLUGIN_ROOT}/skills/blocks/SKILL.md` before writing or changing an article or page. It
describes references such as `{{block:affiliate-note}}` and when to insert or suggest a block. Suggest fitting
blocks at the end of the report, each with a reason.
Use the `blocks` skill to create, change or remove blocks.

## Remove a page

If the page has language variants, see [references/variants.md](references/variants.md). First name the pages linking to it and ask for confirmation, and for published content also
whether there is a replacement, see "Removing addresses" in [references/addresses.md](references/addresses.md). Then remove the source, the
navigation entry and the links to it, store the rule for its address, and update the output with the `render` skill. If the page
should only disappear for a while, set `status: unpublished` instead of removing the source.

## Add a language

Follow [references/add-language.md](references/add-language.md).
