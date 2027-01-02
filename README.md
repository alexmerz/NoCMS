# NoCMS

**The CMS framework without a CMS.** Maintain a website by talking to Claude or Codex, without a CMS or a database, and without a build tool unless you want one.

NoCMS is a framework with plugins for [Claude Code](https://claude.com/claude-code) and [Codex](docs/codex.md): a foundation, not a finished system. It brings a content model, the workflows around it, and modules for output, history and hosting that
you can exchange. What your website looks like and which rules it follows is up to you: you develop that together with your agent.

Where the texts say Claude, this also applies to Codex, unless they say otherwise.

Your content is stored as plain Markdown and JSON files. You say what should change, and Claude
writes the source, generates the pages, checks the result and records the change. You can read, copy and move all files without NoCMS.

> **Status:** 0.22.0, an early version. The data format may still change. So far it has mainly been tried out on Windows.

## What it brings, and what you add

| NoCMS brings | You add, with the help of your agent |
| --- | --- |
| A data format for articles, pages, authors, categories, blocks, images and languages | Your content, and [your own fields](agent/skills/customize/references/customization.md) |
| Workflows for writing, translating, generating, checking, undoing and uploading | Your own rules, for example [how your texts sound](docs/texts.md), or required images |
| Bare HTML templates and a little CSS as a starting point, so that everything can be seen and read | The layout and design. There are no themes to choose from |
| A few [modules](#modules) each for output, history, hosting and redirects | Modules for other output formats, stores or hosting services |

## What it can do

- **Articles and pages** with categories, tags, authors, sources, images and SEO metadata
- **Several languages**, kept in sync or deliberately different, article by article
- **Several domains:** `example.de` can lead to the German pages at `example.com`, or show them itself. Search engines always learn which address counts
- **Author pages** with verifiable profiles, and expert reviews of articles
- **Search engines:** readable addresses, canonical URLs, language links, structured data, sitemap and RSS feeds
- **[Archive pages](docs/overviews.md):** long overviews can be divided by month or week, and so can the sitemap. An archive of all articles is possible as well
- **Internal links** and overlaps between articles, which Claude looks for on its own
- **Reusable blocks** such as a disclaimer or a product box, which Claude suggests where they fit
- **Images** in several sizes, created automatically
- **History:** every change can be traced and undone. You decide which changes visitors see
- **Rechecks:** a date or a period after which an article should be looked at again
- **[Planned publications](docs/publish-later.md):** an article, or a change to it, goes online at a time you set, by your hosting if it can do that, otherwise by Claude
- **Redirects and removed pages:** when an address changes or disappears, Claude remembers what visitors should get instead, and says what your server can do with it
- **Upload over SFTP**, with a plan beforehand, separate consent for overwriting and deleting, and a backup of everything that is replaced
- **Upload to Firebase Hosting** in the Google Cloud, for small websites normally free of charge
- **Checks** of links, metadata, accessibility and content. With Node.js on your computer, a program does the part that needs no judgement in a few seconds. Without it, Claude does everything
- **Quality:** for every article, Claude says how it does against Google's advice for helpful content, and what would improve it. This never keeps you from publishing
- **[Several layouts](docs/layouts.md)**, for example for blog articles and products. Claude shows what a page can contain and gives advice, you decide. It never guesses which page gets which layout
- **[Rules for your texts](docs/texts.md):** style, wording and structure by language, kind of text and author. You import them or say them while you work, Claude puts them in the right place
- **An independent reader:** before a text is published, an agent that has not written it checks it against your rules
- **[Security and privacy](docs/security.md):** code in texts only with your confirmation, and a privacy check before anything is loaded from other servers
- **[Overlays for embeds](docs/security.md#videos-posts-and-maps-wait-for-a-click):** videos, posts and maps from others only load after visitors have turned on their provider. They can see and change their choice at any time
- **[Google Search Console](docs/google-search-console.md)**, as an optional module: Claude compares what people search for with your articles, and suggests improvements. Without tracking your visitors
- **[Bing Webmaster Tools](docs/bing-webmaster-tools.md)**, as another optional module: the same for Bing, and which pages it had problems with
- **[Agents in the cloud](docs/agentic-workflow-google-cloud.md):** a best practice for an agent with Gemini that writes articles on its own, and a person who approves them
- **Editors:** the history shows who asked for a change
- **Your own rules and fields**, kept apart from the plugin, so updates never overwrite them

Claude does not invent facts, sources, credentials or legal texts. If something is missing, it asks. How far each feature has been tried out is in the next table.

### State of the features

- ✅ **Tested:** has worked in practice, on test websites or a real one. So far only on Windows
- 🔨 **Beta:** can be used, but its main part has only been checked by programs or not at all. Look closely at the result
- 📋 **Planned:** intended, without a date

| Feature | State | Still beta |
| --- | --- | --- |
| Articles, pages, categories, tags, authors, blocks | ✅ Tested | |
| Images in several sizes | ✅ Tested | macOS and Linux |
| Several languages, in sync or not | ✅ Tested | |
| Addresses, structured data, sitemap, feeds | ✅ Tested | Rich Results Test of Google |
| Pages written by Claude (`pure-static-html`) | ✅ Tested | Error page, layouts, versions for countries and planned publications |
| Pages generated by Astro | ✅ Tested | Switching an existing website in a conversation |
| Order and content of overview pages, one preview image for the whole website | ✅ Tested | With `pure-static-html` |
| History in files or in Git, restoring | ✅ Tested | Removing content for good, changing from one to the other |
| Several people or agents in a shared Git repository | 🔨 Beta, the Git commands tried out with two copies | The questions in a conversation, a real website |
| Agent with Gemini in the Google Cloud, as a [guide](docs/agentic-workflow-google-cloud.md) | ✅ Tested, on a real website, from fetching to the pull request | Automatic upload of a new article, the email after a failed run, a protected `main` |
| Use with [Codex](docs/codex.md) instead of Claude Code | 🔨 Beta, installation and the check program tried out | Maintaining a website in a conversation, the independent reader, uploads, planned publications, the modules for search engines |
| Checks with the program | ✅ Tested | |
| Upload with SFTP | ✅ Tested, on a real hosting | Other programs than the script it brings |
| Independent reader for texts | ✅ Tested, once | The whole way from writing to publishing |
| Several layouts | 🔨 Beta, tried out with Astro | The conversation about a new layout |
| Versions of a language for countries | 🔨 Beta, tried out with Astro | The questions during setup and update |
| Several domains | ✅ Tested, with Astro and Firebase Hosting | Other ways to get online |
| Rules for texts | 🔨 Beta | Importing a real style guide |
| Redirects and removed pages with `.htaccess` | 🔨 Beta | Your own redirects on a real server, reading an existing file. Leading to `https` and `www` has worked on one |
| Upload to Firebase Hosting, with redirects and removed pages | ✅ Tested, on a real website with the plan Blaze | The plan Spark, the Firebase CLI, undo at the live website |
| Planned publications and changes | 🔨 Beta | A real scheduled task, jobs at a hosting or in the Google Cloud |
| Archive pages by month or week, archive of the whole website, limited overviews, divided sitemap | 🔨 Beta, tried out with Astro | The questions in a conversation, with `pure-static-html`, a real website |
| Confirmation of code in texts, privacy check of other servers | 🔨 Beta | The questions in a conversation, a website with a consent tool |
| Overlays for embeds from others | 🔨 Beta, tried out in a browser with YouTube, X and Instagram | The questions in a conversation, a real website, a consent tool instead of the overlay, screen readers |
| Data from the Google Search Console, as a module of its own | ✅ Tested, on a real website, with read access and with an export | Exports of a single article, making suggested changes |
| Data from the Bing Webmaster Tools, as a module of its own | ✅ Tested, on real websites | Search numbers, because Bing had none for these websites yet, and making suggested changes |

### When it does not fit

If you want a finished system with themes, an editor in the browser and plugins to click together, a classic CMS is the better choice.

There is no search, no forms and no comments. Long overviews are divided by month or week, not into numbered pages. Nothing goes online without your consent. For a [planned publication](docs/publish-later.md), you give it in advance.

### Small and large websites

You choose how the pages are made, and can change it later without losing content or addresses:

- **Claude writes them** (default). Nothing has to be installed. Suitable for up to a few dozen pages, because Claude writes every page again when the layout changes.
- **[Astro](docs/astro.md) generates them.** This needs Node.js on your computer, but takes only seconds: about 13 for a test website with 600 articles. Also suitable for pages with very different layouts.

## Installation

### Codex

Run these commands in a terminal:

```sh
codex plugin marketplace add alexmerz/NoCMS
codex plugin add nocms@nocms
```

Then start a new session. The [guide for Codex](docs/codex.md) describes updates, the optional modules and a first try with the example website. Claude Code and Codex use the same skills and website files.

### Claude Code

Run these commands in a terminal:

```sh
claude plugin marketplace add alexmerz/NoCMS
claude plugin install nocms@nocms
```

Then start a new chat, because the plugin is only loaded at the beginning. The modules for the [Google Search Console](docs/google-search-console.md) and the [Bing Webmaster Tools](docs/bing-webmaster-tools.md) are plugins of their own, which you only install if you want them.

- **In Claude Code in the terminal**, you can enter `/plugin marketplace add alexmerz/NoCMS` and `/plugin install nocms@nocms` instead. The desktop app does not accept `/plugin` with a text after it.
- **In the cloud**, for example in a project on claude.ai, plugins from your computer are not available. Add NoCMS at [claude.ai/customize/plugins](https://claude.ai/customize/plugins).

## First steps

1. Create an empty directory for your website and start Claude Code or Codex in it.
2. Say: "Set up a new website with NoCMS." Claude asks for the name, domain, languages, publisher, author and editors, and how
   earlier versions of your content should be kept.
3. Continue in your own language, for example:
   - "Add a page about our opening hours."
   - "Write an article about baking bread and publish it."
   - "The links should be dark green."
   - "Check the website."
4. Copy the contents of `www-public/` to your web server, or let Claude upload them with SFTP, see [Bring the website online](docs/going-online.md).

To view the website on your own computer, use a small local web server, because links lead to directories. With Python, for example:

```sh
python -m http.server 8000 --directory www-public
```

A complete example in English and German is in [example.com](example.com). Its people and contents are fictional.

## Guides

| Guide | Answers |
| --- | --- |
| [Bring the website online](docs/going-online.md) | How do I upload the website with SFTP, what does Claude ask before, and how do I undo an upload? |
| [Redirects and removed pages](docs/redirects.md) | What happens to old addresses, and what can my server do? |
| [Publish later](docs/publish-later.md) | How does an article go online at a set time, and does my computer have to be on? |
| [Several layouts](docs/layouts.md) | How do products get another layout than blog articles, and who decides which page gets which? |
| [Rules for your texts](docs/texts.md) | How do I import a style guide, how does an author get their own voice, and who checks the texts? |
| [Code and content from others](docs/security.md) | May I insert a video, a map or a script, and what does it mean for my privacy policy? |
| [Long overviews](docs/overviews.md) | What happens when a category has hundreds of articles? |
| [Google Search Console](docs/google-search-console.md) | How are my articles doing in Google, and what could be better? |
| [Bing Webmaster Tools](docs/bing-webmaster-tools.md) | Does Bing find my pages, and what do people search for there? |
| [Several languages and domains](docs/languages.md) | How do I add a translation or a version for another country, what does "synchronized" mean, and how do I use more than one domain? |
| [Pages with Astro](docs/astro.md) | When is it worth it, what do I have to install, and how do I switch? |
| [An agentic workflow in the Google Cloud](docs/agentic-workflow-google-cloud.md) | How does an agent with Gemini write articles on its own, and how do I keep the last word? |
| [Settings](docs/settings.md) | What can I change, and what do I say for it? |

## Skills

Just describe your task. Claude chooses the right skill, but you can also call it directly.

| Skill | Task | For example |
| --- | --- | --- |
| `/nocms:setup` | Set up a website, change domains, publisher or editors | "The website moves to a new domain." |
| `/nocms:create-page` | Write and change content, languages, authors | "Translate this article into German." |
| `/nocms:blocks` | Reusable blocks | "Create a block with our note on affiliate links." |
| `/nocms:render` | Generate the website, change the design | "Make the header smaller." |
| `/nocms:check-page` | Find errors | "Check the website." |
| `/nocms:editorial` | Rules for texts | "Import this style guide." |
| `/nocms:review-text` | Have texts read by an independent agent | "Have someone proofread this article." |
| `/nocms:recheck` | Keep content current | "Show me this article again in 6 months." |
| `/nocms:publish-later` | Publish or change something at a set time | "Publish this article on Monday at 9." |
| `/nocms:history` | Show, compare and restore earlier states | "What has changed since October?" |
| `/nocms:customize` | Own fields and rules | "Every article needs a reading time." |
| `/nocms:deploy` | Put the website online and check it there | "Bring the website online." |

NoCMS sends no reminders. Claude names articles that are due for a recheck when you ask or have the website checked.

## A website with NoCMS

| Directory | Contents |
| --- | --- |
| `data/` | All content: pages, blocks, authors, categories, tags, images and the settings in `site.json` |
| `design/` | Templates and CSS, with Astro also components and the program that generates the pages |
| `config/` | Your own fields and rules, also those for texts, the list of editors, and your own backend and routing modules |
| `history/` | Earlier states, if they are kept as files |
| `reports/` | Check reports |
| `deploy/` | What a backend module remembers, such as the uploaded files, if you choose no other place |
| `www-public/` | The generated website. Never edit it by hand |
| `www-domains/` | The same for other domains, only if they have pages of their own |

Only the contents of `www-public/` and `www-domains/` belong on the web server.

## Several websites and updates

Every website has its own directory with everything that belongs to it. Start Claude Code or Codex there, one chat per website. The plugin itself stores nothing about them.

By default, the plugin is installed for all directories. With `--scope local`, it is installed only for the current one, so websites can use different versions:

```sh
claude plugin install nocms@nocms --scope local
```

Update it with these commands. For a local installation, run them in the directory of the website and add `--scope local` to the second one:

```sh
claude plugin marketplace update nocms
claude plugin update nocms@nocms
```

An update does not change your websites. Start a new chat and say "Bring the website up to date" to add what the new version needs, without losing your design. What is new is in the
[changelog](agent/CHANGELOG.md).

## Modules

Content, output, storage, hosting and redirects do not depend on each other. A website selects its modules in `data/site.json`:

| Setting | Decides | Available |
| --- | --- | --- |
| `render` | What the content is turned into | [`pure-static-html`](agent/render/pure-static-html/RENDER.md): plain HTML and CSS without JavaScript, written by Claude (default)<br>[`astro`](agent/render/astro/RENDER.md): the same pages, generated by a program, with components. Needs Node.js |
| `store` | Where the history is kept | [`files`](agent/store/files/STORE.md): in ordinary files (default)<br>[`git`](agent/store/git/STORE.md): in a Git repository |
| `backend` | How the website gets online | [`manual`](agent/backend/manual/BACKEND.md): you copy the files yourself (default)<br>[`sftp`](agent/backend/sftp/BACKEND.md): uploads them to any hosting with SFTP<br>[`gcp-simple-firebase`](agent/backend/gcp-simple-firebase/BACKEND.md): uploads them to Firebase Hosting in the Google Cloud |
| `routing` | How redirects and removed addresses take effect | [`pages`](agent/routing/pages/ROUTING.md): forwarding pages, on any server (default)<br>[`htaccess`](agent/routing/htaccess/ROUTING.md): rules for Apache servers<br>[`firebase`](agent/routing/firebase/ROUTING.md): rules for Firebase Hosting<br>[`manual`](agent/routing/manual/ROUTING.md): you enter them at your provider |

The modules for the [Google Search Console](google-search-console/skills/google-search-console/SKILL.md) and the [Bing Webmaster Tools](bing-webmaster-tools/skills/bing-webmaster-tools/SKILL.md) are not chosen there. They are plugins of their own, so that nobody loads them who does not use them.

A module consists mainly of instructions in Markdown. How to write your own, for example for another output format, a database or a hosting
service, is described for [render modules](agent/render/README.md), [store modules](agent/store/README.md),
[backend modules](agent/backend/README.md) and [routing modules](agent/routing/README.md).

Backend and routing modules can live in the website itself, in `config/backend/` and `config/routing/`. Say "Develop a backend module for WebDAV", for example, to try one out without changing the plugin.
[DEVELOP.md](agent/backend/DEVELOP.md) describes this and how a proven module becomes part of the plugin.

## Details

| Topic | Document |
| --- | --- |
| Fields of articles and pages, with links to sources, rechecks and public changes | [data-format.md](agent/skills/create-page/references/data-format.md) |
| Settings of the website | [site-settings.md](agent/skills/create-page/references/site-settings.md) |
| Addresses, categories and redirects | [addresses.md](agent/skills/create-page/references/addresses.md) |
| Versions of a language for countries | [country-versions.md](agent/skills/create-page/references/country-versions.md) |
| Languages and synchronization | [variants.md](agent/skills/create-page/references/variants.md) |
| Authors, reviews and publisher | [authors.md](agent/skills/create-page/references/authors.md) |
| Images and their metadata | [images.md](agent/skills/create-page/references/images.md) |
| Editors | [editors.md](agent/skills/setup/references/editors.md) |
| Internal links | [internal-links.md](agent/skills/create-page/references/internal-links.md) |
| Reusable blocks | [block-format.md](agent/skills/blocks/references/block-format.md) |
| All files with their formats, and JSON Schemas for them | [schemas](agent/schemas/README.md) |
| Rules for texts | [rulebook.md](agent/skills/editorial/references/rulebook.md) |
| Own fields and rules | [customization.md](agent/skills/customize/references/customization.md) |

## This repository

| Directory | Contents |
| --- | --- |
| `agent/` | The plugin: `skills/`, `agents/`, `render/`, `store/`, `backend/`, `routing/` and `schemas/` |
| `docs/` | The guides for users |
| `google-search-console/` | The optional plugin `nocms-google-search-console` |
| `bing-webmaster-tools/` | The optional plugin `nocms-bing-webmaster-tools` |
| `tools/` | Helpers for developing the plugin |
| `.claude-plugin/` | The marketplace entry for the installation |
| `example.com/` | The example website. Its history and check reports are only in the repository, not in the release archives |

To try out changes to the plugin, start Claude Code with `claude --plugin-dir ./agent` and check it with `claude plugin validate ./agent`.

Claude reads the instructions again in every chat, so they should stay short: what only one module needs belongs in its directory, and what is rarely needed in a file of its own that is read only then.
`python tools/instruction-size.py` compares the size for typical tasks with the last release. Run it before every release.

Keep the table [State of the features](#state-of-the-features) up to date: with every new feature, and when something has been tried out in practice. New features start as "Beta". "Tested" needs a real try, automatic tests alone are not enough.

The `check-page` skill has a program for everything that can be decided without judgement. The checklists stay the only place that says what is checked: the program reads them and leaves open what it cannot do.
After every change to the checklists, the data format or the program, run `python tools/test-check.py`. It builds mistakes into the example website, at least one for every item, and the program has to find them.

After changes to `google-search-console/` or to `--inventory` of the check program, run `node tools/test-google-search-console.mjs`. For `bing-webmaster-tools/`, it is `node tools/test-bing-webmaster-tools.mjs`. Neither needs access to the search engine. Both modules look for mostly the same things, so check whether a correction in one `compare.mjs` belongs into the other as well.

The data formats also exist as [JSON Schemas](agent/schemas/README.md). After every change to a format, run `node tools/test-schemas.mjs`. It compares them with the descriptions, the examples and the example website. With the directory of a
website, it checks that one as well.

NoCMS is for Claude Code and Codex, and every change has to work in both:

- `version` and `name` are the same in `.claude-plugin/plugin.json` and `.codex-plugin/plugin.json` of a plugin.
- Plugins are listed in both marketplaces, `.claude-plugin/marketplace.json` and `.agents/plugins/marketplace.json`.
- Every `SKILL.md` begins with a paragraph "In Codex". If a skill needs something only Claude Code has, it says there what Codex does instead.
- After changes to plugins or skills, run `python tools/test-codex.py`. It needs the Codex CLI and installs everything in a temporary profile.

## License

[MIT](LICENSE)
