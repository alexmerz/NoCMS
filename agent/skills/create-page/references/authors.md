# Authors

Readers and search engines should be able to see who stands behind an article and why this person can be
trusted on the topic (E-E-A-T: experience, expertise, authoritativeness, trust). Every author therefore
has a profile in `data/authors/<id>.json` and a page of their own. The id is the file name without its
extension, in the same characters as other file names. It never changes.

## Honesty

This matters more than a complete profile:

- Never invent, embellish or guess anything about an author, not even as a placeholder on a published
  website. Take over only what the user says or what a source given by the user says. Ask about gaps or
  leave the field out.
- Do not create fictional authors for real websites. If an article has no personal author, use an
  `organization`, such as the editorial team.
- A portrait shows the real person. No generated portraits, no stock photos.
- Publish personal details only if the person agrees. Ask the user about this once when creating a
  profile of someone else. Private contact details do not belong in a profile.
- `reviewedBy` and `reviewedAt` are set only if the user says that this review took place. Never conclude it
  from anything else, and never count your own check as a review.

## Fields

| Field | Required | Meaning |
| --- | --- | --- |
| `type` | yes | `person` or `organization` |
| `name` | yes | Only the name, without title or position |
| `slug` | yes | Last part of the address, the same in all languages |
| `summary` | yes | One sentence per language: who is this, and why do they write here |
| `honorificPrefix` | no | Title before the name, e.g. `Dr.` Only for persons |
| `jobTitle` | no | Position per language. Only for persons |
| `affiliation` | no | Employer or organization: `name` and optionally `url` |
| `image` | no | Portrait or logo, file name from `data/media/`, see [images.md](images.md) |
| `bio` | no | Longer text per language. An empty line starts a new paragraph |
| `expertise` | no | List of areas: `label` per language and optionally `category` with an id from `data/categories.json` |
| `experience` | no | First-hand experience with the topics, per language |
| `credentials` | no | List of degrees, certificates and awards: `name` per language, optionally `issuer`, `year` and `url` as evidence |
| `profiles` | no | List of official profiles elsewhere, such as ORCID or LinkedIn: `label` and `url` |
| `custom` | no | Values of the fields defined in `config/fields.json` |

```json
{
  "type": "person",
  "name": "Maria Example",
  "slug": "maria-example",
  "summary": { "en": "Maria Example has been building websites since 2005." },
  "honorificPrefix": "Dr.",
  "jobTitle": { "en": "Web developer" },
  "affiliation": { "name": "Example Ltd.", "url": "https://example.com/" },
  "expertise": [{ "label": { "en": "Accessibility" }, "category": "accessibility" }],
  "credentials": [
    { "name": { "en": "PhD in Computer Science" }, "issuer": "Example University", "year": 2010, "url": "https://example.com/thesis" }
  ],
  "profiles": [{ "label": "ORCID", "url": "https://orcid.org/0000-0000-0000-0000" }]
}
```

Texts per language are needed in every language in which the author has a page. When an author is used in
another language for the first time, translate them.

## In articles

- `authors` lists everyone who is named as an author, in display order.
- `reviewedBy` is a list of the ids of experts who checked the content, `reviewedAt` the time of the review.
  They belong together. Suggest a review for topics that affect health, finances, safety or legal questions,
  because trust matters most there. Authors cannot review their own article.
- A review applies only to the language variant that was reviewed, even if the variants are synchronized. A
  translation counts as reviewed only if the user says so.
- After a substantial change to a reviewed article, ask whether it was reviewed again. Until then, the old
  date stays.

## Author pages

An author has a page in every language in which at least one published article names them in `authors` or
`reviewedBy`. The address is `<language>/<authorPath>/<slug>`, see [addresses.md](addresses.md).

With `authorPages` set to `false` in `data/site.json`, no author has a page. Articles still name their authors and show the `summary`, but without a link, and the
structured data refers to their `profiles` instead. Links to `author:<id>` and navigation entries with `author` are not possible then. This fits if the publisher is the only
author. `aboutPage` can introduce them. If author pages were already online, their addresses need rules, see "Removing addresses" in [addresses.md](addresses.md).

## Publisher

`publisher` in `data/site.json` says who is responsible for the website:

| Field | Required | Meaning |
| --- | --- | --- |
| `type` | yes | `organization` or `person` |
| `name` | yes | Name of the publisher |
| `logo` | no | File name from `data/media/` |
| `profiles` | no | List of official profiles, like those of authors |

`aboutPage` of each language is the page that introduces the publisher, relative to
`data/pages/<language>/`. It is optional but recommended, because it answers who runs the website and why.
