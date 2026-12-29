# Pages with Astro

NoCMS can make your pages in two ways. You can start with the first one and change later. Your texts, images and addresses stay the same.

| | Claude writes the pages (`pure-static-html`) | A program generates them (`astro`) |
| --- | --- | --- |
| Suitable for | Small websites with one layout | Many pages, or pages with very different layouts, such as a product website |
| You need | Nothing else | Node.js and about 200 packages on your computer |
| A change of the layout | Claude writes every page again | Takes seconds, whatever the number of pages |
| Layout | HTML templates and CSS | Components and CSS, JavaScript where you want it |
| Without Claude | You can read and change all files | In addition, you can generate the website yourself |

[Astro](https://astro.build) is free and open source. Visitors notice nothing of it: they still get plain HTML files, and your web server needs nothing special.

## What do I have to do?

Say "Switch the website to Astro", or choose it when you set up a new website. Claude looks at what your computer already has. If something is missing, such as Node.js or a newer version of it, Claude tells you the exact steps for
your computer and does what it can do itself, but only after you have agreed.

If you cannot install anything on your computer, stay with the first way.

## What happens to my design?

When you switch, Claude transfers your present design and shows what is different. The old one stays in the history. In `design/`, everything in `src/` belongs to you. The directory `nocms/` belongs to the plugin and is replaced
by updates, so do not change anything there.

Pages can have a layout of their own: "I want a layout for product pages, with a large image at the top and three columns." Header, footer and page width stay the same. See [Several layouts](layouts.md).

## Can I generate the website myself?

Yes, in a terminal in the directory `design/`:

```sh
npm ci
npm run build
```

The first command is only needed once, or after an update. If something in your content is wrong, such as a link to a page that does not exist, the program names it and leaves the website as it was.
