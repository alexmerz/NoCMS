# Settings

You do not have to edit any file: say what you want, and Claude changes the setting, generates the website again and records the change. The settings are in `data/site.json`.

| Setting | Decides | Default | Say, for example |
| --- | --- | --- | --- |
| `name`, `baseUrl`, `publisher` | Name, domain and who is responsible | – | "The website moves to a new domain." |
| `domains` | What visitors see at further domains, see [languages.md](languages.md#several-domains) | None | "example.de should lead to the German pages." |
| `languages`, `defaultLanguage` | Languages, their navigation and fixed texts | – | "Add 'Contact' to the navigation." |
| `rootPage` | What visitors see at the domain itself, see [languages.md](languages.md) | The start page in the primary language | "The canonical URL of the start page should be /de/." |
| `timeZone` | Time zone of all dates | That of your computer | "The website is in the time zone of Lisbon." |
| `showTime` | Whether dates show the time | No | "Show the time with the dates." |
| `imageInfo` | Which details of images are visible | Description and credit | "Do not show image descriptions." |
| `defaultImage` | One image, such as a logo, as the preview when somebody shares a page without an image of its own | None | "Use our logo as the preview for all pages." |
| `changeInfo` | What visitors see of changes: nothing, the date, the number or a list | Date | "Show a list of the changes under articles." |
| `externalLinksNewTab` | Whether links to other websites open in a new tab | Yes | "Open external links in the same tab." |
| `authorPages` | Whether authors have pages of their own | Yes | "I do not want author pages." |
| `overviewArchive`, `overviewLimit` | How many articles an overview shows, and whether there are archive pages, see [overviews.md](overviews.md) | You decide during the setup | "Divide the overviews by month." |
| `siteArchive` | Whether there is an archive of all articles by month or week, see [overviews.md](overviews.md) | No | "I want an archive with all articles." |
| `sitemapSplit` | Whether the sitemap is divided by month or week | No | "Divide the sitemap by month." |
| `urlStyle` | Whether addresses end in `/` or in `.html` | `/` | "The addresses should end in .html." |
| `defaultCategory` | Category for articles without one | "General" | "New articles belong to 'News' by default." |
| `render` | How the pages are made, see [astro.md](astro.md) | Claude writes them | "Switch the website to Astro." |
| `store` | Where earlier versions are kept | Git repository, if there is one, otherwise files | "Keep the history in Git." |
| `backend` | How the website gets online, see [going-online.md](going-online.md) | You copy the files | "Upload the website with SFTP from now on." |
| `routing` | How redirects and removed addresses take effect, see [redirects.md](redirects.md) | Forwarding pages | "My provider offers redirects. Can we use them?" |
| `routingNotices` | How often Claude says that a redirect does not fully work on your server | With every change | "Do not remind me about the redirects each time." |

`imageInfo` and `changeInfo` are defaults. Single images and articles can differ, for example: "Show the description of this image."

Changing `urlStyle` or the domain changes the address of every page. Claude explains the consequences before.

All fields are described in [site-settings.md](../agent/skills/create-page/references/site-settings.md).

## Your own rules and fields

What the settings do not cover, you can define yourself, in `config/`:

- **Rules** apply to content, generating and checking: "Every article needs an image."
- **Rules for texts** say how your texts sound: "Always address readers informally." See [Rules for your texts](texts.md).
- **Fields** are additional details: "Every article needs a reading time."

Updates of the plugin never overwrite them. See [customization.md](../agent/skills/customize/references/customization.md).

## Design

NoCMS brings no finished layout, only bare templates and a little CSS as a starting point. Both are in `design/` and belong to you. Some pages can have a layout of their own, such as products, see [Several layouts](layouts.md). Header, footer and page width stay the same on all pages, unless you want something else. Describe what should look different: "Make the header smaller." "Show a small symbol after links that open in a new tab, with a text for screen readers."
The [example website](../example.com) has such a symbol.
