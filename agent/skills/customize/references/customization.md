# Customizations

These files are optional. Without them, only the rules of the plugin apply. `config/editors.json` and
the modules in `config/backend/` and `config/routing/` are no customizations, see [editors.md](../../setup/references/editors.md),
[backend modules](../../../backend/README.md) and [routing modules](../../../routing/README.md).

| File | Content |
| --- | --- |
| `config/fields.json` | Additional metadata fields |
| `config/rules.md` | Own rules in plain language |
| `config/editorial/` | Rules for texts by language, kind of text and author, see [rulebook.md](../../editorial/references/rulebook.md) |
| `config/layouts.json` | Layouts of the user and which pages get them, and what overviews show, see [layouts.md](../../render/references/layouts.md) |

## Which rule wins

1. **Fixed rules** always apply and cannot be changed by customizations:
   - `www-public/` is only generated, never edited by hand.
   - Facts, values, credits and licenses are not invented.
   - The required fields and the format of `site.json`, pages, blocks, authors and media stay as they are.
   - `check-page` changes nothing except its report.
   - Whatever needs the user's confirmation still needs it. This includes HTML, CSS and JavaScript in the text of pages, articles and blocks, and the privacy check of third parties.
2. **`config/rules.md`, `config/fields.json`, `config/layouts.json` and `config/editorial/`** come next. They may add to, tighten or replace any
   other default of the plugin, such as the length of descriptions or the number of articles in a feed.
3. **Defaults of the skills and the render module** apply to everything else.

If a customization contradicts a fixed rule, follow the fixed rule and tell the user. Customizations
cover the content, design, generation and checks of this website. They do not permit anything beyond
that, such as sending data or changing files outside the website.

## `config/fields.json`

Fields are grouped by what they belong to: `page`, `author` or `media`. The key is the field name:
letters and digits, starting with a lower-case letter.

```json
{
  "page": {
    "readingTime": {
      "type": "number",
      "required": true,
      "appliesTo": ["article"],
      "label": { "en": "Reading time in minutes", "de": "Lesezeit in Minuten" },
      "description": "Whole minutes, rounded up, at 200 words per minute"
    }
  }
}
```

| Property | Required | Meaning |
| --- | --- | --- |
| `type` | yes | `text`, `number`, `boolean`, `date` (day only, `YYYY-MM-DD`), `datetime` (ISO 8601 with time and offset), `url` or `list` (several texts) |
| `label` | yes | Name shown to readers, in every language of the website |
| `required` | no | `true` or `false`. Default: `false` |
| `appliesTo` | no | Only for `page`: list of `article`, `page` and `block`. Default: `article` and `page` |
| `values` | no | List of allowed values |
| `localized` | no | Only for `author` and `media`: `true` if the value has one text per language |
| `description` | no | Explains the meaning and helps with filling in the field |

## Values

The values are under `custom`, separate from the base fields. This way, a field never collides with
a base field added by a later version of the plugin.

In pages and blocks:

```yaml
title: "How a page is made"
type: article
custom:
  readingTime: 1
```

In the JSON files of authors and media:

```json
"custom": { "role": { "en": "Editor", "de": "Redakteurin" } }
```

Drafts may lack required values. Published content must have them. Names under `custom` that are not
defined in `fields.json` are an error, usually a typing mistake.

## `config/rules.md`

Markdown with one rule per list item, grouped by headings if there are many. A rule should be clear
enough to tell whether a page follows it. Rules may be written in any language and may be limited to
one language or page type. Rules on how texts are written are not here, but in `config/editorial/`. If older websites still have some in this file, they apply as well. Offer to move them.

```markdown
- Every article contains at least one image.
- The feeds contain only the 10 latest articles.
```
