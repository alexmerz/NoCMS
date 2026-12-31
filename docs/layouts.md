# Several layouts

NoCMS is not a design engine and has no themes. It starts with one bare layout that shows everything a page has. If some pages should look different, such as products next to blog articles, you create a layout for them, and Claude helps you
with the decisions.

## Create a layout

Say what you need, for example: "I want a layout for product pages, without author and date." Claude then

1. asks what these pages are for and what visitors should do there,
2. shows you everything a page can contain: heading, summary, authors, publication date, date of the last change, lead image, text, categories, tags, author boxes, sources, and your own fields such as a price,
3. recommends a selection and an order, with reasons from the view of readers, search engines and marketing. You decide,
4. asks which pages should get the layout, and names the pages that will change,
5. creates it after you have agreed.

Claude never creates a layout on its own. Header, navigation, footer and page width stay the same everywhere, unless you want something else.

## Which page gets which layout?

As soon as there is more than one layout, you say how to tell them apart:

| Criterion | For example |
| --- | --- |
| Type | All articles, or everything that is not an article |
| Category, tag | All articles in "News" and the categories below it |
| Author, language | All pages in German |
| A field of your own | A field "Kind of page" with the values "Blog" and "Product" |
| A single page | "Only the page about the workshop." |

Criteria can be combined, and can have exceptions. You can also name a standard layout for all other pages.

**Claude does not guess.** If several layouts fit a page, or none does, it asks you and does not generate the page until this is clear. "Which page has which layout?" shows you the present state with the reasons.

## Overviews

The overview of a category or tag lists its articles with title, date and summary, newest first. You can change this for each category or tag: "The overview of my products should show no dates and follow the main navigation." Possible are the
order by date, by title, as in the navigation, or one you name, and you can leave out the date or the summary. An overview with another order than by date always shows all articles, see [Long overviews](overviews.md).

## Good to know

- A layout changes only what is visible. Search engines still get authors and dates of articles as data. If a page should show neither, it is usually better as a page than as an article. Claude points this out.
- Author pages have no layouts of this kind. Their template can be changed as a whole.
- With many layouts or pages, [Astro](astro.md) is the better choice.

How it is stored is described in [layouts.md](../agent/skills/render/references/layouts.md).
