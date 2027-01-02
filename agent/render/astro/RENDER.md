# Render module: astro

A program generates the website with [Astro](https://astro.build). Pages, addresses, metadata, feeds and sitemap are the same as with
[pure-static-html](../pure-static-html/RENDER.md), which describes them in detail. Claude does not write any page, but starts the program and works on the design.

| Part | Where | Belongs to |
| --- | --- | --- |
| Core: reads the content, addresses, languages, data for search engines, feeds, sitemap, sizes of images | `design/nocms/` | the plugin. Never change it |
| Settings of the core | `design/nocms.json` | this module, see "Settings" |
| Layouts, components, templates, CSS | `design/src/` | the user |
| Files copied as they are, such as `favicon.ico` | `design/public/` | the user |
| Packages and their exact versions | `design/package.json`, `design/package-lock.json` | both: the user may add packages |
| Installed packages | `design/node_modules/` | nobody. Can be restored at any time, never recorded |

Everything needed is in the website, so it can be generated without the plugin and without Claude.

## What it needs

- Node.js in an even version, at least the one under `engines` in `design/package.json`, with `npm`
- access to the npm registry for the installation
- about 200 packages in `design/node_modules/`. Afterwards, no connection is needed

Check it before the setup and whenever the program reports that something is missing: `node --version`, `npm --version`, and whether `design/node_modules/` exists.

If something is missing, do not stop at "Node.js is required". Find out the system, how programs are installed there, and whether an older Node.js or a version manager already exists. Then tell the user:

1. what is missing, what it is for, and that it is free of charge
2. the exact steps for this computer, one after the other, with the command or the page to open, and which of them you can do yourself
3. what changes: an update of Node.js can affect other projects on the computer. If there are any, suggest a version manager
4. how to see that it worked, and whether Claude Code or Codex has to be restarted to find the new program

Install nothing without consent. This applies to Node.js and to the packages. If the user does not want it or it is not possible, such as on a computer managed by a company, offer `pure-static-html`.

Install the packages with `npm ci` in `design/`. It installs exactly the versions in `package-lock.json`. Do not use `npm install` for this and do not update packages unasked. The core turns off the usage statistics that Astro would
otherwise send.

## Setup for a new website

1. Check "What it needs".
2. Copy `assets/design/` completely to `design/`, including `.gitignore`.
3. Copy the texts from `assets/design/nocms/strings.json` to the `strings` of every language in `data/site.json` and translate them. Keep the parts in braces such as `{authors}`.
4. Fill in `design/nocms.json`, see "Settings".
5. Install the packages after consent.

## Settings

`design/nocms.json` repeats what the other modules require, because the program cannot read their descriptions. Compare it before generating if `backend`, `routing` or their settings have changed:

| Setting | Value |
| --- | --- |
| `errorPage` | `errorPage` of the backend module, `null` for `none` |
| `forwardingPages` | `true` if the routing module has `pages` set to `yes`, otherwise `false` |
| `images.mode` | `images` of the backend module: `output`, `url` or `server` |
| `images.url`, `images.widths`, `images.types`, `images.limitMB` | Only for `url`: `imageUrl`, `imageWidths` (a list, leave out for `any`), `imageTypes` (list without dots), `imageLimit` in megabytes |
| `imageSizes` | `sizes` for images in the `content` and for a `portrait`. Must fit the CSS, see [IMAGES.md](../pure-static-html/IMAGES.md) |
| `templateImages` | List of the images from `data/media/` the design uses directly, such as a logo |
| `feedLength` | Optional: number of articles in a feed, default 20 |

## Generate

Run `npm run build` in `design/`. It always generates everything, which takes seconds, and then changes only those files in `www-public/` whose content is different. There is no scope to determine.

- If something in the content is wrong, such as a link that leads to nothing, the program names every problem and changes nothing in `www-public/`. Correct the source, never the output or the core.
- At the end it lists files in `www-public/` that it did not create, such as removed pages. Look at them, name them to the user, and remove them after confirmation with `npm run build -- --clean`, which deletes all of
  them except names beginning with a dot, such as `.htaccess`. If only some should go, delete these one by one. Files needed by the server may be among them.
- With `npm run build -- --out <directory>`, the result goes to another directory, for example to compare it with the present one before changing something.
- With `domains` in `data/site.json`, it generates one directory per domain in `www-domains/` in the same run. With `--out <directory>`, they are in `<directory>-domains/`. It names directories of domains that no longer exist. Remove them after confirmation.
- The program adds the comment `Made with Text-Centipede NoCMS` to every page, the sitemap, the feeds and `robots.txt`. The templates need not contain it.
- `config/rules.md` is not read by the program. Rules about the output are implemented in `design/src/` or `nocms.json`. If a rule contradicts the core, say so.

To view the website, use a local web server for `www-public/`.

## Design

`design/src/` belongs to the user. Everything may be changed as long as every layout contains `<Head page={page} />` within its `<head>`:

| Directory | Content |
| --- | --- |
| `templates/` | One file per kind of page: `page`, `article`, `category`, `tag`, `author`, `archive`, `notFound`, `redirect`, and one for each layout of the user: `product.astro` for the layout `product`, see "Layouts" |
| `layouts/`, `components/`, `styles/` | What the templates are made of. All templates share the frame in `layouts/Base.astro`, see "One frame for all pages" in the `render` skill |
| `blocks/` | `default.astro` for reusable blocks, `<name>.astro` for a single one |

Do not create a directory `src/pages/`: which pages exist is decided only by the content.

Every template gets `page`. The most important values:

| Value | Content |
| --- | --- |
| `title`, `abstract`, `lang`, `kind`, `id`, `siteName` | Texts, not yet escaped. Astro does that with `{…}` |
| `strings` | Fixed texts of the language |
| `byline`, `review`, `updated` | Finished HTML, use `set:html`. Missing if there is nothing to show |
| `leadImage` | For `<Image image={…} />` |
| `parts` | The text. Output it with `<Content page={page} />` |
| `custom.<field>` | Customized field with `label`, `value` and `html`. Missing without a value. Authors and images have `custom` as well |
| `navigation`, `languages`, `breadcrumb`, `homeUrl`, `feedUrl` | Entries with `label`, `href`, and `current` |
| `terms`, `authors`, `sources`, `changes` | Parts of articles, see the supplied components |
| `articles`, `subcategories`, `reviewed`, `profile` | Parts of overview and author pages. `articles` is already in the right order. `date` and `abstract` of an article are missing if `overviews` in `config/layouts.json` leaves them out, so test for them |
| `archiveUrl` | Address of the archive of the whole website. Missing without `siteArchive`, so test for it |
| `archive` | On overview and author pages: links to their archive pages, with `label` and `href`. On an archive page: to the next newer and older one. Missing if there are none. The component `Archive.astro` shows them |
| `link('about.md')`, `link('category:web')` | Address of a page, category (`category:`), tag (`tag:`) or author (`author:`) or the archive of the whole website (`archive:all`) in the same language, or `link('de/ueber.md')` in another one. A full URL if it is at another domain |
| `external('https://…')` | Attributes for a link to another website according to `externalLinksNewTab`: `<a {...page.external('…')}>` |
| `image('logo.svg')` | An image from `data/media/`, for `<Image image={…} plain />`. Name it in `templateImages` |
| `embed('<iframe …>')` | HTML of an embed behind its overlay, normally by way of `<Embed>`, see below |
| `root` | Path to the top level, for files from `design/public/` |

`Head`, `Image`, `Content` and `Embed` are in `design/nocms/components/`.

**Embeds from others:** The program puts the overlay described in [embedding.md](../../skills/create-page/references/embedding.md) in place of every embed in a text or block by itself, together with the list of what is turned on and `embeds.js`. If something is missing for it, such as `privacyUrl`, it stops and names it. In a template of the
design, place the code in `<Embed page={page}>…</Embed>`, with `is:inline` on scripts. How it looks is decided by the rules for `.embed`, `.embed-overview` and `[role="switch"]` in `styles/style.css`.

### Layouts

[layouts.md](../../skills/render/references/layouts.md) says how the user decides on a layout. The program reads `config/layouts.json`, chooses the layout, and stops with the names of the pages if the choice is not clear. `standard` is `article.astro` or
`page.astro`. Without the file, `template` in a page names its template.

Start the template of a new layout as a copy of `article.astro` and arrange it. The program passes on only the `elements` of the layout: `title`, `byline`, `review`, `updated`, `abstract`, `leadImage`, `authors`, `sources` and `changes` are
values of `page` with the same name, `text` is `<Content page={page} />`, and `categories`, `tags` and `hashtags` are the groups in `page.terms`. Two values exist only with such a layout, as finished HTML: `authorNames` and `published`. Everything can be missing
or empty, so test for it. `page.layout` is the name of the layout, for example for a class on an element within the frame. Check that every element of the layout is in the template, including `custom.<field>`.

### Rules

- Texts belong into the content, not into templates, so that they can be translated, checked and restored. The template of a layout for products arranges the text, the blocks and the lead image of the page.
- Always create links with these values, never by hand. They are then right with every `urlStyle` and `rootPage`.
- JavaScript only if the user wants something that needs it. Everything important has to work without it. Components of a framework such as React or Vue need further packages and an entry in `design/astro.config.mjs`. Ask before installing.
- CSS in a component applies only there. Put general rules into `styles/style.css`.
- Keep the accessibility described in the checklists of `check-page`.

## After an update of the plugin

1. Replace `design/nocms/` completely with `assets/design/nocms/`. If it differs from the state the plugin last delivered, somebody has changed it: show the difference first and suggest a place in `design/src/` for it.
2. If `dependencies` or `engines` in `assets/design/package.json` differ, enter these versions in `design/package.json` and keep packages the user has added. Without packages of the user, copy `package-lock.json`, otherwise update it with
   `npm install` after consent. Then install as described above.
3. Compare `nocms.json` and the files in `src/` with those of the plugin. Add what is missing, and overwrite nothing.
4. Generate and look at the difference in `www-public/` before reporting.
