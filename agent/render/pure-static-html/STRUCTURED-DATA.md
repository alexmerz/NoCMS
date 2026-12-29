# Structured data

`{{structured_data}}` contains one `<script type="application/ld+json">` per line, each with one JSON object
on one line, with `"@context": "https://schema.org"`. Write `<` as `\u003c`. All URLs are full URLs. Leave out
properties without a value. Everything in it is also visible on the page or belongs to its metadata. Never
add anything that is not in the source.

| Page | Objects in this order |
| --- | --- |
| Start page of a language | Publisher, `WebPage` if there is an image |
| Article | `Article`, `BreadcrumbList` |
| Author page | `ProfilePage`, `BreadcrumbList` |
| Overview page | `CollectionPage` if there is an image, `BreadcrumbList` |
| Other page | `WebPage` if there is an image, otherwise none, and the placeholder is empty |

The image is the `leadImage` of the page, otherwise `defaultImage` from `data/site.json`. Without both, there is none.

## BreadcrumbList

`itemListElement` with one `ListItem` per entry of the breadcrumb: `position` from 1, `name` and `item` (URL).

## Author reference

Used in articles for every author and reviewer:

- `@type`: `Person` or `Organization`
- `name`: only `name`, without title or position
- `url`: URL of the author page
- for persons `honorificPrefix` and `jobTitle`

## Publisher

- `@type`: `Organization` or `Person`, `name`
- `url`: URL of the `aboutPage` in the language of the page, otherwise of the start page of the language
- `logo` (for persons `image`): URL of the image
- `sameAs`: list of the URLs from `profiles`

## Article

- `@type`: `Article`
- `headline`: `title`, `description`: `abstract`, `inLanguage`: language of the page
- `image`: list with the URL of the lead image, otherwise of the `defaultImage`
- `datePublished`: `displayPublished`, `dateModified`: `date` of the newest entry in `changes`
- `citation`: list with one entry per source: `@type` `CreativeWork`, `name`, `url`, and if present `author` (`@type` `Person`, `name`; one per name) and `publisher`
  (`@type` `Organization`, `name`)
- `author`: list with one author reference per author, never several names in one
- `publisher`: the publisher
- `mainEntityOfPage`: `@type` `WebPage`, `@id` with the canonical URL, and after a review `reviewedBy` (list of
  author references) and `lastReviewed` (`reviewedAt`)

## WebPage and CollectionPage

- `@type`: `WebPage`, for overview pages `CollectionPage`
- `name`: `title`, `description`: like `{{seo_description}}`, `url`: the canonical URL, `inLanguage`
- `primaryImageOfPage`: `@type` `ImageObject`, `url` of the image

## ProfilePage

- `@type`: `ProfilePage`, `url`: URL of the page, `inLanguage`
- `primaryImageOfPage` with the `defaultImage`, only if the author has no `image`. It is never the `image` of the author
- `mainEntity`: author reference plus
  - `description`: `summary`, `image`: URL of the image
  - `sameAs`: list of the URLs from `profiles`
  - `knowsAbout`: list of the `label` from `expertise`
  - for persons `worksFor`: `@type` `Organization`, `name` and `url` from `affiliation`
  - for persons `hasCredential`: list with `@type` `EducationalOccupationalCredential`, `name`, `url` and
    `recognizedBy` (`@type` `Organization`, `name` from `issuer`)
