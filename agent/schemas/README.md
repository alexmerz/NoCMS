# JSON Schemas of the data formats

For programs, editors and other agents that read or write the files of a website. They follow [JSON Schema](https://json-schema.org) 2020-12. Claude does not need them for writing or checking: the descriptions explain what a field means,
and they decide if both ever differ.

| File of the website | Schema | Description |
| --- | --- | --- |
| `data/site.json` | [site](site.schema.json) | [site-settings.md](../skills/create-page/references/site-settings.md) |
| `data/pages/<language>/<path>.md`, the metadata. The same in `data/planned/` | [page](page.schema.json) | [data-format.md](../skills/create-page/references/data-format.md) |
| `data/blocks/<language>/<name>.md`, the metadata | [block](block.schema.json) | [block-format.md](../skills/blocks/references/block-format.md) |
| `data/authors/<id>.json` | [author](author.schema.json) | [authors.md](../skills/create-page/references/authors.md) |
| `data/media/<file>.json` | [media](media.schema.json) | [images.md](../skills/create-page/references/images.md) |
| `data/categories.json` | [categories](categories.schema.json) | [categories-tags.md](../skills/create-page/references/categories-tags.md) |
| `data/tags.json` | [tags](tags.schema.json) | [categories-tags.md](../skills/create-page/references/categories-tags.md) |
| `data/block-categories.json` | [block-categories](block-categories.schema.json) | [block-format.md](../skills/blocks/references/block-format.md) |
| `data/redirects.json` | [redirects](redirects.schema.json) | [addresses.md](../skills/create-page/references/addresses.md) |
| `data/third-party.json` | [third-party](third-party.schema.json) | [embedding.md](../skills/create-page/references/embedding.md) |
| `config/fields.json` | [fields](fields.schema.json) | [customization.md](../skills/customize/references/customization.md) |
| `config/layouts.json` | [layouts](layouts.schema.json) | [layouts.md](../skills/render/references/layouts.md) |
| `config/editorial/types.json` | [text-types](text-types.schema.json) | [rulebook.md](../skills/editorial/references/rulebook.md) |
| `config/editors.json` | [editors](editors.schema.json) | [editors.md](../skills/setup/references/editors.md) |

`common.schema.json` contains what several of them share. All files have to stay next to each other.

**Modules** have theirs in `schemas/` in their own directory: `settings.schema.json` for `backendSettings` or `routingSettings`, and others for the files they keep. Modules without settings have none.

## What they do not cover

- Anything that concerns several files: whether an id, a link or an image exists, whether addresses are unique, whether language versions fit together. The `check-page` skill does that.
- Values under `custom`, which depend on `config/fields.json`, and which `strings` a language needs, which depends on the render module (`strings.json` in its `assets/`).
- The text below the metadata.

In a Markdown file, the metadata between the lines `---` has to be read first. Points in time are texts: some YAML programs turn them into a date of their own, which does not fit then.

After every change to a format, change the description and the schema, and run `node tools/test-schemas.mjs` in the repository. It compares both.
