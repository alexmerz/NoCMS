---
name: render
description: Generates a NoCMS website from its sources into www-public/, completely or only the pages affected by a change, and changes its layout, templates or CSS in design/. Use it when the user wants pages regenerated, a layout of its own for some pages (such as products or blog articles), a different look, colors, header, footer or structure of the page, or another output format. It does not write content (create-page) and does not put anything online (deploy).
---

**In Codex**, resolve the `CLAUDE_PLUGIN_ROOT` placeholder in all instructions and commands to the absolute path of `../..` from this installed skill directory. Quote paths and keep the website as the working directory.

# Generate the website

These things are kept apart:

| Task | Skill | Described by |
| --- | --- | --- |
| Content | `create-page`, `blocks` | Data format |
| Turning content into files | this one | Render module, `render` in `data/site.json` |
| Bringing the files to visitors | `deploy` | Backend module, `backend`, and routing module, `routing` in `data/site.json` |

## Modules

Read `${CLAUDE_PLUGIN_ROOT}/render/<render>/RENDER.md` before generating or changing anything in `design/`. If `render` is missing or there is no
such module, list the directories in `${CLAUDE_PLUGIN_ROOT}/render/` and ask which one to use. Do not improvise an output format.

Read only the section "Requirements" in the `BACKEND.md` of the backend module, from `config/backend/<backend>/` in the website if it exists there, otherwise
from `${CLAUDE_PLUGIN_ROOT}/backend/<backend>/`. It says what the output must look like for this
backend, for example who takes care of the sizes of images. If `backend` is missing, use `manual`. If there is no such module, ask.

If there is a `data/redirects.json`, look up `pages` in the section "Capabilities" in the `ROUTING.md` of the routing module, from `config/routing/<routing>/` or `${CLAUDE_PLUGIN_ROOT}/routing/<routing>/`
in the same way. It says whether forwarding pages are needed. If `routing` is missing, see `${CLAUDE_PLUGIN_ROOT}/routing/README.md`.

If the website has a `config/` directory, its files take precedence over the defaults, see
`${CLAUDE_PLUGIN_ROOT}/skills/customize/references/customization.md`.

If there is a `config/layouts.json`, read [references/layouts.md](references/layouts.md) from "Which layout a page gets" on. If it is not clear which layout a page gets, ask. Never decide it yourself.

## Generate

1. If the module has a section "What it needs", make sure that everything is there. Determine the scope with the table in `RENDER.md`. Generate only what it names, or everything if the user wants it.
2. Generate from the sources, never by editing the output. Only content with `status: published` is generated.
3. Check with the `check-page` skill, limited to what was generated.

When another skill calls this one, it takes care of recording and reporting. Generating alone changes no source and needs no record.

## Change the design

1. Sync with the store module, as described in the `create-page` skill.
2. Change the files in `design/`, never the templates of the plugin. Keep the accessibility described in the checklists of `check-page`.
   HTML, CSS and JavaScript are allowed here. Before something is loaded from another server, such as a font, a script, a map or a video, do the privacy check in
   `${CLAUDE_PLUGIN_ROOT}/skills/create-page/references/embedding.md`. Nothing from others comes in unasked: suggest a copy on the own server first.
3. Generate everything the scope table names, check, record with the store module and report.

**One frame for all pages.** This applies to every render module. Header, navigation, footer and the width of the page are the same on every page, including the start page, pages with
a layout of their own and the error page. The frame exists once and the templates share it. Where a module needs a complete file per template, keep these parts identical.
A layout of its own concerns only the content within the frame: it may use the full width, or be narrower so that long texts stay readable. Deviate only if the user wants it for
certain pages. Point out that the pages then differ, and suggest noting it in `config/rules.md`, so that it is not reported as an error.

## Layouts

A website can have several layouts, for example one for blog articles and one for products. Every one of them is created because the user wants it, with elements they chose, and they say which pages get it. Read
[references/layouts.md](references/layouts.md) before creating, changing, assigning or removing one: it lists what a page can show, what to advise, and how criteria work. Never create a layout unasked, and never guess which one is meant.

## Change the render module

1. Explain what changes for visitors and for the user, such as programs the new module needs. Addresses stay the same as far as `urlStyle` allows it. Ask for confirmation.
2. Sync with the store module, so that the present design is recorded and can be restored.
3. Do the setup of the new module next to the present templates in `design/`. Transfer the present look: CSS, header, footer, templates of the layouts, templates of blocks, customized fields. Name what cannot be transferred.
4. Change `render`, generate everything into a temporary directory outside `www-public/` if the module can do that, and compare titles, addresses, metadata and texts with the present output. Explain every difference.
5. Generate into `www-public/` and check. After consent, remove the templates of the old module from `design/`, and files in `www-public/` nothing refers to any more.
6. Record with the store module and report.
