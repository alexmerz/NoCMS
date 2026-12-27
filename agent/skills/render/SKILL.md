---
name: render
description: Generates a NoCMS website from its sources into www-public/, completely or only the pages affected by a change, and changes its layout, templates or CSS in design/. Use it when the user wants pages regenerated, a different look, colors, header, footer or structure of the page, or another output format. It does not write content (create-page) and does not put anything online (deploy).
---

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

## Generate

1. Determine the scope with the table in `RENDER.md`. Generate only what it names, or everything if the user wants it.
2. Generate from the sources, never by editing the output. Only content with `status: published` is generated.
3. Check with the `check-page` skill, limited to what was generated.

When another skill calls this one, it takes care of recording and reporting. Generating alone changes no source and needs no record.

## Change the design

1. Sync with the store module, as described in the `create-page` skill.
2. Change the files in `design/`, never the templates of the plugin. Keep the accessibility described in the checklists of `check-page`.
3. Generate everything the scope table names, check, record with the store module and report.

## Change the render module

Explain what changes for visitors. Addresses stay the same as far as `urlStyle` allows it. After confirmation, do the setup of the new module, change
`render` and generate everything.
