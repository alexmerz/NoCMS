# Block format

## `data/blocks/<language>/<name>.md`

The name follows the rules for file names of pages. It is **the same in all languages** and connects the language
versions, so `data/blocks/en/affiliate-note.md` and `data/blocks/de/affiliate-note.md` are the same block. It never
appears on the website. If it changes, change all references.

A block has the same fields as an article, with the same meaning as in the
[data format](../../create-page/references/data-format.md), except for those that need a page of its own.

| Field | Required | Meaning |
| --- | --- | --- |
| `id` | yes | Like for pages, unique across pages and blocks |
| `type` | yes | `block` |
| `mode` | yes | `fixed`, `fields` or `generated`, see below |
| `title` | yes | Name of the block in this language. Also read out by screen readers |
| `blockCategories` | no | List of ids from `data/block-categories.json`. Only for the user's orientation |
| `useWhen` | yes | When the block is useful, clear enough to decide it for a given page |
| `use` | no | `always`: insert it whenever `useWhen` applies. `suggest`: only suggest it. `manual`: only if the user asks. Default: `suggest` |
| `perLanguage` | no | `true`: whether the block is needed is decided for each language version of a page on its own, even if the page is synchronized. Example: a note that a text was machine-translated. Default: `false` |
| `placement` | no | Where it is inserted: `start` (before the text), `end` (after the text) or `free` (where it fits). Default: `free` |
| `fields` | with `mode: fields` | The values a page provides, see below |
| `show` | no | List of what is visible besides the text: `title`, `abstract`, `byline`. Default: nothing |
| `synchronized` | in several languages | `true` or `false`, like for pages |
| `status`, `version`, `lastModified`, `firstPublished`, `displayPublished` | like for articles | `version` is optional |
| `recheck`, `recheckFrom`, `recheckNote` | no | Like for articles |
| `sources` | no | Like for articles. They are added to the sources of the page |
| `abstract`, `authors`, `reviewedBy`, `reviewedAt`, `changes`, `leadImage`, `leadImageShow`, `custom` | no | Like for articles. `byline` needs `authors`. The lead image may be of any size and format |
| `embeds` | with code in the text | Like for articles. Templates of blocks in `design/` belong to the design |
| `changeInfo` | no | `none`, `date` or `count`. Default: `none`, regardless of the website |

Not allowed are `slug`, `canonical`, `seoTitle`, `seoDescription`, `robotsIndex`, `robotsFollow`, `primaryCategory`,
`categories`, `tags`, `hashtags`, `searchIntent`, `textType`, `template` and `variantGroup`. A block is not listed anywhere: not in overviews, feeds, the sitemap or on
author pages.

The text follows the same rules as in pages. Links and images are relative to the file of the block. Use `title` with
`show` instead of a heading. If a block needs headings, they start with `###`.

## Modes

| `mode` | Text of the block | In the page |
| --- | --- | --- |
| `fixed` | Appears the same everywhere | Only the reference |
| `fields` | Contains placeholders for values | Reference with values |
| `generated` | Instruction for Claude, never shown | Reference with the finished content |

```yaml
mode: fields
fields:
  - name: product
    label: "Product"
    type: text
    required: true
  - name: price
    label: "Price"
    type: text
```

`name` consists of letters and digits, starts with a lower-case letter and is the same in all languages. `type` is `text`, `number`, `date`, `datetime` or `url`.
In the text of the block, `{price}` stands for the value and `{price.label}` for the label. If a value is missing, the paragraph or list item
containing it is left out. Values are plain text without Markdown.

## References

Always in a paragraph of its own, in pages and articles:

```markdown
{{block:affiliate-note}}

{{block:product-box product="Example" price="20 €"}}

{{block:key-points}}
- First point
- Second point
{{/block}}
```

- `{{/block}}` closes the reference directly before it. Generated content contains no references to other blocks.
- Write a quotation mark in a value as `\"`.
- The version in the language of the page is used. If it does not exist, never use another language. Only country versions with a `fallback` use the block of their default version, see [country-versions.md](../../create-page/references/country-versions.md).
- Only `published` blocks are output. A reference to another one is an error.
- Blocks may contain references to other blocks, but never to themselves, not even through others.
- The content of a `generated` block is part of the page. It is not written again when the website is generated. When the text of the page changes,
  check whether it still fits.

`blocksDeclined` in a page lists the names of blocks the user does not want there.

## Languages

Everything a reader sees and `useWhen` is in the language of the version. In a synchronized block, translate `title`, `abstract`, `useWhen`, the text, `label` and
notes in `changes`. All other fields have the same value, except `id`, `firstPublished` and reviews, as described in
[variants.md](../../create-page/references/variants.md). Switching works as described there, including the question about the source of truth.

If a page and a block are both available in several languages, each language version of the page uses the block in its language. A block that is not
synchronized may say something different in every language, for example because the law differs.

## `data/block-categories.json`

A flat list: the id with a `label` in every language of the website and optionally a `description`.

```json
{
  "legal": {
    "label": { "en": "Legal", "de": "Rechtliches" },
    "description": { "en": "Notes required by law or for transparency", "de": "Rechtlich nötige oder transparente Hinweise" }
  }
}
```

These ids have nothing to do with those in `data/categories.json`, even if they are the same.
