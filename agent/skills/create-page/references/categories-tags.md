# Categories and tags

Part of the [data format](data-format.md), which says how articles use them.

## `data/categories.json`

Categories are hierarchical and predefined. The key is the id, unique within the whole tree, in lower-case
letters, digits and hyphens. `label` and `slug` have one text per language. `slug` is the part of the
address and unique among its siblings. `description` (one text per language, shown on the overview
page and used for search engines) and `children` are optional:

```json
{
  "web": {
    "label": { "en": "Web", "de": "Web" },
    "slug": { "en": "web", "de": "web" },
    "description": { "en": "Everything about websites.", "de": "Alles über Webseiten." },
    "children": {
      "accessibility": {
        "label": { "en": "Accessibility", "de": "Barrierefreiheit" },
        "slug": { "en": "accessibility", "de": "barrierefreiheit" }
      }
    }
  }
}
```

## `data/tags.json`

Tags are predefined too, but have no hierarchy. `label`, `slug` and `description` work like those of
categories:

```json
{
  "html": {
    "label": { "en": "HTML", "de": "HTML" },
    "slug": { "en": "html", "de": "html" }
  }
}
```
