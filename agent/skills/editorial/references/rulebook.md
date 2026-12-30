# The rulebook of a website

For everyone who writes or imports rules for texts: Claude, people and other tools. NoCMS itself brings no rules of style, only the basics in [writing.md](writing.md).

## Files

The place of a file says when its rules apply. Every file is optional.

| File in `config/editorial/` | Applies to |
| --- | --- |
| `<language>/general.md` | Every text in this language |
| `<language>/types/<type>.md` | Texts with this `textType` |
| `<language>/authors/<author>.md` | Texts by this author: the own voice |
| `<language>/authors/<author>/<type>.md` | Texts of this kind by this author |
| `types.json` | The kinds of text |

`<language>` is a key from `languages` in `data/site.json`, `<author>` the id of a file in `data/authors/`, `<type>` an id from `types.json`. Files anywhere else in this directory are followed by nobody, and the check reports them.

**Which rule wins:** the more specific one, in the order of the table. A rule meant to hold against more specific ones has to say so itself, for example "This always applies, also for all authors." Fixed rules of NoCMS always win, see
[customization.md](../../customize/references/customization.md). Two rules that contradict each other in the same file are a mistake: ask which one is meant.

**Countries:** NoCMS has no setting for countries yet. If the key of a language contains one, such as `pt-br`, its directory already belongs to this country. Otherwise, a rule for one country can only be in `general.md`, if the readers
are there. Do not decide this yourself: ask, and mention that it then applies to the whole language.

## Contents

Markdown, **written in the language of the texts**, so that no meaning is lost: rules for German texts are in German, with German examples. One rule per list item, grouped by headings.

```markdown
# Regeln für alle deutschen Texte

## Ansprache

- Sprich Leserinnen und Leser mit „du“ an, klein geschrieben.

## Formulierung

- Schreibe aktiv. Nicht: „Der Kuchen wird gebacken.“ Sondern: „Du backst den Kuchen.“

## Aufbau

- Der erste Absatz beantwortet die Frage aus der Überschrift.
```

- A rule is clear enough to tell whether a text follows it, and gives an example where it helps.
- A file contains only what differs from or adds to the more general ones, not their rules again.
- Imported rules are under a heading that names their origin and the date, such as `## Redaktionshandbuch (importiert am 30.12.2026)`, with headings below it. Rules added later are under other headings. This way, a new version of the source can replace the old one without
  touching anything else.
- The rules are about texts: style, wording, structure, spelling, terms. Other rules, such as "every article has an image", belong into `config/rules.md`, and what is visible on a page into `config/layouts.json`.
- They are internal and never part of the output.

## `config/editorial/types.json`

```json
{
  "news": {
    "label": { "en": "News", "de": "Nachricht" },
    "useWhen": "Reports something that has just happened, without an opinion"
  }
}
```

The key is the id: lower-case letters, digits and hyphens. A page names it in `textType`.

| Field | Required | Meaning |
| --- | --- | --- |
| `label` | yes | Name in every language of the website. Internal |
| `useWhen` | yes | When a text is of this kind, in one or two sentences. In the language of the user |

A kind of text says how a text is written. It is independent of `type` (`article` or `page`), of categories, which say what it is about, and of layouts, which say what a page shows.
