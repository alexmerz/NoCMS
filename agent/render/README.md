# Render modules

A render module describes how the content in `data/` becomes files. How these get online is the job of the
[backend modules](../backend/README.md). The skills know
only the content. Everything about the output format belongs in a module.

A website selects its module with `render` in `data/site.json`. The value is the name of a directory
here.

| Module | Output |
| --- | --- |
| [pure-static-html](pure-static-html/RENDER.md) | Plain HTML files, CSS, sitemap and RSS feeds |

## Contents of a module

| File | Purpose |
| --- | --- |
| `RENDER.md` | Setup for a new website, scope after a change, removing pages, generation rules |
| `STRUCTURED-DATA.md` | Optional: rules for data for search engines |
| `IMAGES.md` | Optional: sizes and formats of images |
| `CHECKS.md` | Checks of the output, in addition to the checklists of `check-page` |
| `assets/` | Starter templates and files, copied to the website during setup |

Rules for modules:

- Read from `data/`, `design/` and `config/`, write only to `www-public/`.
- Make no assumptions about the server. Read what it needs from the section "Requirements" of the backend module, and from `pages` of the [routing module](../routing/README.md)
  whether it wants forwarding pages for redirects.
- Do not require changes to the format of pages, authors or media.
- Describe how fields from `config/fields.json` are output.
- Generate only pages with `status: published`.
- The top level `/` has the content of the start page in the primary language, as described under "The top level" in [addresses.md](../skills/create-page/references/addresses.md). It only forwards if `rootPage`
  is `redirect`.

To add a module, create its directory with these files and add it to the table above.
