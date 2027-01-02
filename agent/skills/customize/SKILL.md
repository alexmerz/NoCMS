---
name: customize
description: Adapts a NoCMS website to its owner by defining additional metadata fields and own rules in config/. Use it when the user wants extra information on pages, articles, authors or images (such as a price or reading time), wants something to always or never apply to the website (such as required images), or wants to change or remove such customizations. Rules on how texts are written belong to editorial.
---

**In Codex**, resolve the `CLAUDE_PLUGIN_ROOT` placeholder in all instructions and commands to the absolute path of `../..` from this installed skill directory. Quote paths and keep the website as the working directory.

# Customize a website

Customizations belong to the website, in `config/` next to `data/`. Never change the files of the
plugin for them: updates overwrite those files. Read
[references/customization.md](references/customization.md) first. It describes the files and which
rule wins in a conflict.

## Steps

1. **Find the website.** Look for the directory with `data/site.json`. If there are several, ask.
2. **Choose the right place:**

   | The user wants | Place |
   | --- | --- |
   | A value of its own on every page, article, author or image | Field in `config/fields.json` |
   | A rule on how texts are written: style, wording, form of address, structure, voice | `config/editorial/`, with the `editorial` skill |
   | Another rule for content, generating or checking | Rule in `config/rules.md` |
   | Dates with or without the time | `showTime` in `data/site.json`, then generate the whole website again |
   | Titles, descriptions or credits of images visible or hidden by default | `imageInfo` in `data/site.json`, then generate the whole website again |
   | One image, such as a logo, as the preview of all shared pages | `defaultImage` in `data/site.json`, then generate the whole website again |
   | The date, number or list of public changes visible by default | `changeInfo` in `data/site.json`, then generate the whole website again |
   | Links to other websites in a new tab or in the same one | `externalLinksNewTab` in `data/site.json`, then generate the whole website again. For links in `design/`, change the templates |
   | Another place for the history, such as Git | `store`, with the `history` skill |
   | Content or a box that recurs in several pages | A reusable block, with the `blocks` skill |
   | A layout of its own for some pages, such as products | `config/layouts.json` and `design/`, with the `render` skill |
   | Another order in the overview of a category or tag, or an overview without dates | `overviews` in `config/layouts.json`, with the `render` skill |
   | A different look | `design/`, with the `render` skill |
   | Another hosting, or a backend module of their own | `backend` and `config/backend/`, with the `deploy` skill |
   | Another way for redirects and removed addresses, such as an API of the provider | `routing` and `config/routing/`, with the `deploy` skill |
   | Fewer or more notices about redirects that do not work | `routingNotices` in `data/site.json` |

   Do not add a field for something a base field already covers. If the request contradicts a fixed
   rule, say so and suggest another way.
3. **Clarify only what matters:** which pages a field applies to, whether it is required, and
   whether it should be visible. If a field should not be visible, do not add it to the design.
4. **Write the definition or rule.** First sync with the store module, as described in the `create-page` skill. Create `config/` and the file if they do not exist. Keep the
   existing entries and the user's wording.
5. **Bring existing content in line.** List the pages, authors or images that lack a required value
   or break a new rule. Ask for the values and never invent them. If the user does not have them
   yet, offer to make the field optional.
6. **Show the field**, if wanted, as described in the `RENDER.md` of the render module.
7. **Generate** the affected pages with the `render` skill and **check** them with
   `check-page`. Then record all changes of the task together with the store module.
8. **Report** what now applies, which files were changed and what is still missing.

Talk to the user in their language. They do not need to know the format of the files.

## Change or remove a field

Name the affected content and ask for confirmation, because values are lost when a field is removed.
Then change the definition, the values under `custom` and the placeholders in `design/` together, and record it like every other change.
