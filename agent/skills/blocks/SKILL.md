---
name: blocks
description: Creates, changes, lists, organizes, inserts or removes reusable blocks of a NoCMS website, such as a disclaimer, a product box or a summary box that appears in several articles. Use it when the user wants something to recur or always look the same, asks which blocks exist, wants to change a text everywhere at once, or when a passage repeats across pages.
---

**In Codex**, resolve the `CLAUDE_PLUGIN_ROOT` placeholder in all instructions and commands to the absolute path of `../..` from this installed skill directory. Quote paths and keep the website as the working directory.

# Reusable blocks

A block is content of its own that appears only inside pages and articles. It has no address. Besides its content it says
when it is useful, so that you can suggest it. Read [references/block-format.md](references/block-format.md) first.

The ground rules, customizations, store module and the steps sync, generate, check, record and report of the
`create-page` skill apply here as well. Talk to the user in their language.

## List

Show the blocks grouped by block category, with the title, what they are for, their languages, their status and how many
pages use them. Use the labels in the user's language if there are any. Name languages in which a block is missing.

## Create

1. Look for an existing block with the same purpose. Offer to change it or to use it as it is.
2. Clarify only what matters: the wording, whether it is the same everywhere (`mode`), and when it should be used (`useWhen`,
   `use`). If it concerns only single language versions, such as a note on a translation, set `perLanguage: true`. Suggest an existing block category, and ask before defining a new one.
3. **Never invent legal statements.** The user provides or confirms the wording of disclaimers and similar texts,
   in every language. Say that a translation of a legal text needs to be checked for the other country.
4. Create the block in the language of the request. Its text follows `${CLAUDE_PLUGIN_ROOT}/skills/editorial/references/writing.md`. If the website has several languages, offer the others. Do not
   translate unasked.
5. Leave it `unpublished` until the user wants to use it.
6. Name the existing pages it would fit according to `useWhen`, and ask whether to insert it there. This also applies to
   `use: always`, because it changes published pages.

## Change

First name the pages that use the block, in all languages, because they all change. If it is synchronized, change all
languages. Generate these pages again. Their own `lastModified`, `version` and `changes` stay as they are.

- `fixed`: nothing changes in the pages.
- `fields`: if a required field is added or a field is renamed or removed, adapt the values in all pages. Ask for missing values.
- `generated`: if the instruction changes, ask whether existing content should be written again.

If a changed text matters to readers, suggest an entry in `changes` of the pages. Never add it unasked.

## Suggest

Follow this when writing a page, after a substantial change, and when the user asks for ideas:

1. Always do this step, even if the user did not mention blocks. Compare the page with `useWhen` of all published blocks that exist in its language. Skip those with `use: manual`, those already on the
   page and those listed in `blocksDeclined` of the page.
2. With `use: always`, insert the block if `useWhen` clearly applies, and name it in the report. If it is unclear, ask.
3. With `use: suggest`, name the block, the reason in one sentence and the place, and insert it only after a yes. Put the
   suggestion into the final report, where the user sees it.
4. If the user declines, add the block to `blocksDeclined` of the page. This also works for `always`, but only if the user
   explicitly does not want it there.

Suggest only what helps the readers of this page. No suggestion is better than a weak one. If a block would fit but does not
exist in the language of the page, say so and offer to create it.

If the same or nearly the same passage appears in at least two pages, suggest a **new** block for it.

## Insert

Insert the reference at `placement`, unless the user names another place. Take values of `fields` only from the page or the user, never invent
them. For `generated`, follow the instruction, use only what the page says, and store the result in the page. If the page is
synchronized, insert the block in all its languages, unless it has `perLanguage: true`, and translate values and generated content. If the block is missing in one of them, ask.

## Remove

If pages use the block, name them and ask whether to remove the references, keep the content as normal text, or cancel. Then remove
all language versions together with the references. The same applies before setting a used block to `unpublished`.

## Block categories

They only help the user to find their way among the blocks. They have nothing to do with the categories of articles, never
appear on the website, and do not influence suggestions. Before removing one, ask where its blocks should go.
