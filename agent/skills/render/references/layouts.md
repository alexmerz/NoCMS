# Layouts

A layout decides which elements of a page visitors see, in which order, and how they are arranged. NoCMS is not a design engine: it brings no themes and invents no look. It keeps the user on track with clear choices, says what is
possible, and gives advice. The user decides.

## Guardrails

- **Only on request.** A layout exists because the user wanted it. Never create one unasked, not even if a page seems to need it. Suggest it in one sentence instead.
- **Never guess which layout a page gets.** If the criteria fit no layout or several, or the user's description can be understood in more than one way, stop and ask. Name the pages concerned and the possible answers.
- **One frame.** Header, navigation, language selection, breadcrumb, footer and page width are not part of a layout, see "One frame for all pages" in the [render skill](../SKILL.md).
- **Layouts are for articles and pages.** Overview pages of categories and tags have choices of their own, see "Overviews". Author pages, forwarding pages and the error page only have the templates of the render module.
- **Metadata stays.** A layout changes only what is visible. Title, description, addresses and data for search engines come from the page.

## Create a layout

1. **Purpose.** Ask what the pages are for and what visitors should do there: read, compare, buy, get in touch. Ask for examples from the present pages. An existing layout may be enough.
2. **Elements.** Show the user all elements from the table below in their own words, together with the fields from `config/fields.json`, and say which ones these pages have values for. Recommend a selection and an order for
   this purpose, with a short reason for everything you add or leave out. If something is missing, such as a price, name the ways: a field (`customize` skill) or a reusable block (`blocks` skill).
3. **Advice.** Use the table and "Advice by purpose". Say it once and accept the decision. Do not claim that something improves the ranking for certain.
4. **Look.** Ask how it should be arranged, for example one or two columns, a large image, narrow or wide text. Without a wish, keep to the present look.
5. **Criteria.** As soon as there is more than one layout, the user has to say which pages get which one, see "Which layout a page gets". The normal layout, `standard`, counts as one. Offer the criteria that really separate the pages of
   this website. Repeat the rule in plain words and **list the published pages that will change**, and those that keep their layout. With Node.js, `node ${CLAUDE_PLUGIN_ROOT}/skills/check-page/scripts/check.mjs <website> --layouts`
   lists the layout of every page with the reason, as soon as the rules are written.
6. **Confirmation** of elements, order and criteria. Only then sync with the store module, write `config/layouts.json` and the template. Where the template is, and how elements get into it, is described in the `RENDER.md` of the render module.
7. **Generate** the pages concerned, check, show the user one of them, record and report. Name the rule in the report.

To change criteria, repeat steps 5 to 7. Before removing a layout, name the pages using it and ask what they get instead.

## Elements

| Element | What visitors see | Advice |
| --- | --- | --- |
| `title` | The main heading | Always there, exactly once. Says what the page is about, for visitors and search engines |
| `byline` | Authors and publication date in one line | For articles, guides and news. Readers and search engines want to know who wrote something and when |
| `authorNames` | Only the names of the authors | Instead of `byline`, if the date does not matter |
| `published` | Only the publication date | Instead of `byline`, for example for announcements by the organization. An old date makes a timeless page look outdated |
| `review` | Who checked the content, and when | Important for health, money and law. Only articles have it |
| `updated` | The date of the newest public change | Shows that the content is maintained. Appears only if there are `changes` |
| `abstract` | The summary before the text | Tells visitors quickly whether they are in the right place. On a product page, it can be the promise in one or two sentences |
| `leadImage` | The large image | Draws attention, but delays the text on small screens. It is used for social networks in any case |
| `text` | The text with its images and blocks | Always there |
| `categories` | Categories with links to their overview pages | Helps visitors to find more, and links related content. Only articles have them |
| `tags` | Tags with links to their overview pages | The same. Leave them out if there are hardly any |
| `hashtags` | Hashtags without links | Rarely useful on the website itself |
| `authors` | A box per author with portrait, position and summary | Creates trust with expert knowledge. Out of place on product and contact pages |
| `sources` | The list of sources | Recommended wherever statements rely on others |
| `changes` | The list of public changes | Useful for topics where corrections matter. Appears only with `changeInfo` `list` |
| `custom.<field>` | A field from `config/fields.json`, with its label | Whatever the user has defined, such as a price or a reading time |

`title` and `text` belong to every layout. `byline` already contains `authorNames` and `published`: use either the one or the others. An element without a value on a page is left out there. Articles always have authors and a date.
Pages can have `authors` as well, and have a date once they are published.

## Advice by purpose

| Purpose | Usually shown | Usually left out | Remark |
| --- | --- | --- | --- |
| Blog article, guide, news | `title`, `byline`, `updated`, `abstract`, `leadImage`, `text`, `categories`, `tags`, `authors`, `sources` | – | This is the normal layout for articles |
| Product, service | `title`, `abstract`, `leadImage`, `text`, fields such as a price | Authors, date, categories | One clear next step, such as an order or a contact, early on the page and again at the end. NoCMS creates no product data for search engines |
| Landing page of a campaign | `title`, `abstract`, `text` | Everything that distracts from the one goal | The promise has to match the ad or link visitors come from |
| Expert content on health, money or law | As for an article, with `review` and `sources` | – | Who is behind the content matters most here |
| Legal notice, contact | `title`, `text` | Authors, lead image | A date only if the version matters |

**Article or page?** An `article` is listed in overviews and feeds, and search engines get its authors and date as data. This data should match what visitors can see. If a layout for articles shows neither authors nor date, say so and ask whether these are
really articles: products are usually of the type `page`. Changing the type changes the address, see [addresses.md](../../create-page/references/addresses.md).

## `config/layouts.json`

The file exists only if the user has created a layout or changed an overview. It does not depend on the render module.

```json
{
  "default": "standard",
  "layouts": {
    "product": {
      "purpose": "Presents one product and leads to the contact page",
      "elements": ["title", "abstract", "leadImage", "text"]
    }
  },
  "rules": [
    { "layout": "product", "when": { "type": "page", "custom.pageType": "product" } }
  ]
}
```

| Property | Required | Meaning |
| --- | --- | --- |
| `default` | no | Layout of all pages no rule fits: a name from `layouts`, or `standard`. Without it, every page needs a rule that fits |
| `layouts` | unless there are `overviews` | The layouts of the user. The key is the name: lower-case letters, digits and hyphens. It is also the name of the template |
| `rules` | no | Which pages get which layout |
| `overviews` | no | What overview pages show, and in which order, see "Overviews" |

`standard` is the normal layout of the render module, with all elements. This name and `page`, `article`, `category`, `tag`, `author`, `redirect` cannot be used for own layouts.

A layout:

| Property | Required | Meaning |
| --- | --- | --- |
| `purpose` | yes | What it is for, in one sentence. Helps to suggest it for new pages |
| `elements` | yes | The elements it shows, in the order the user decided on |

A rule:

| Property | Required | Meaning |
| --- | --- | --- |
| `layout` | yes | A name from `layouts`, or `standard` |
| `when` | yes | Criteria a page has to meet, all of them |
| `not` | no | Exceptions: a page meeting one of these criteria is not meant |

## Which layout a page gets

1. If the page has a `template`, this layout, whatever the rules say. It is meant for single pages, and is set only if the user names the page.
2. Otherwise, the layout of the rules that fit. Several rules may lead to the same layout.
3. If no rule fits, `default`.

If rules lead to different layouts, or nothing fits and there is no `default`, the page has no layout. **It is not generated, and nothing decides by order or likelihood.** Ask the user, with the page and the rules, and make the rules unambiguous: with a
further criterion, an exception in `not`, or a `template` for this one page.

| Criterion | Fits if |
| --- | --- |
| `type` | The page is an `article` or a `page` |
| `primaryCategory` | The primary category is this one, or below it |
| `category` | One of its categories, primary or not, is this one, or below it |
| `tag` | It has this tag |
| `author` | It has this author |
| `language` | It is in this language |
| `custom.<field>` | The field has this value. With a list, one of its entries |

The values are ids, not labels. A list of values means one of them. Only articles have categories and tags. Say that a category includes those below it, if there are any.

**A type of page as a field:** if pages differ by what they are, and no category expresses it, suggest a field such as `pageType` in `config/fields.json`, with the allowed `values` `blog` and `product`, see
[customization.md](../../customize/references/customization.md). It is `required` if there is no `default`. Then fill it in on the existing pages together with the user.

## Overviews

Without an entry, the overview page of a category or tag lists every article with its title, publication date and abstract, newest first. That suits a blog. For products, guides in several parts or documentation, a fixed order without dates often helps
visitors more. As with layouts: only on request, recommend it in one sentence, and confirm it before writing.

```json
"overviews": [
  { "when": { "category": "products" }, "elements": ["title", "abstract"], "order": "navigation" }
]
```

| Property | Required | Meaning |
| --- | --- | --- |
| `when` | yes | Criteria the overview has to meet, all of them: `category`, `tag`, `language`. As above, a category includes those below it |
| `not` | no | Exceptions, with the same criteria |
| `elements` | no | What is shown of every article: `title` (always there), `published`, `abstract`. Default: all of them |
| `order` | no | `date`: newest first, the default. `title`: by title. `navigation`: as in the main navigation of the language. Or a list with the `id` of articles, or their `variantGroup`, which applies to all languages |

An entry has `elements`, `order` or both. With `navigation` or a list, articles not named there come last, newest first. If entries with different results fit the same overview, **it is not generated**: ask the user and add an exception. If the
articles show no date, suggest to leave it out in their overview too. An overview with an `order` other than `date` always shows all articles, see [archives.md](../../create-page/references/archives.md). The order of the feeds does not change. The heading, the description and the links to subcategories stay, and so do the lists on author pages.

If a new article is not in the list or the navigation, say that it comes last, and ask whether that is right.

## New and changed pages

If `config/layouts.json` exists, find out the layout of a page before generating it, and name it in the report. A change of a category, tag, author or field can change the layout: say so before. If a new page obviously serves the `purpose` of a layout but no
rule leads there, point it out and ask.
