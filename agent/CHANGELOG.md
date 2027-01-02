# Changelog

Every version has a section. "Websites" says what existing websites need. The `setup` skill reads it after an update.

A new version needs a new `version` in `.claude-plugin/plugin.json` and the same one in `.codex-plugin/plugin.json`. Without it, installed plugins are not updated. If the data format changes so that older
versions can no longer read it, `formatVersion` goes up as well, and "Websites" describes the conversion.

## 0.22.0

- NoCMS also works as a plugin for Codex, with the same skills, modules and website files. The optional modules for the Google Search Console and the Bing Webmaster Tools are available there as well. See `docs/codex.md` in the repository.
- The example website has a new article in both languages, about the benefits of a static website.

**Websites:** nothing to do. The same website can be maintained with Claude Code and with Codex.

## 0.21.0

- Several people or agents can work on the same website in a shared Git repository. The store module `git` looks on the remote before every task and offers to take over what others have added. Before, it did this only if it happened to know that something was missing.
- Before every upload, the `deploy` skill makes sure that nothing is missing that others have added. Otherwise, an upload from an old state would take their pages offline again. Store modules have the new operation `Current` for this.
- New guide, for people and not a skill: a best practice for an agentic workflow in the Google Cloud, with Gemini, a pull request as approval, and NoCMS as the tool. See `docs/agentic-workflow-google-cloud.md` in the repository.

**Websites:** nothing to do. With `git` and a remote, a question may appear before a task. Whoever wants to take over changes without being asked says so once, and it is noted in `config/rules.md`.

## 0.20.0

- New optional module `nocms-bing-webmaster-tools`, a plugin of its own in the same marketplace: it compares the data of the Bing Webmaster Tools with the content of the website, names pages Bing had problems with, suggests improvements and makes those the user agrees to. Whoever does not install it has nothing of it. See `docs/bing-webmaster-tools.md` in the repository.

**Websites:** nothing to do.

## 0.19.1

- The optional module for the Google Search Console is now called `nocms-google-search-console`, before `nocms-search-console`. Whoever has it installed updates the marketplace and installs it once under the new name.

**Websites:** nothing to do without the module. With it, run `claude plugin marketplace update nocms` and `claude plugin install nocms-google-search-console@nocms`, with the same `--scope` as before. Rename `config/search-console.json` to `config/google-search-console.json` and correct mentions in `config/rules.md`. The content of the file stays the same.

## 0.19.0

- Embeds from others, such as videos, posts and maps, are hidden behind an overlay until the visitor turns them on. The overlay names the provider and links to its privacy policy, and can show a sentence or an image as a preview. The choice counts for all embeds of the provider on the website, stays in the browser of the visitor, and can be taken back
  at the embed or in a list of everything that is turned on. The render modules do this by themselves, for embeds in texts and blocks. In the design, there is the component `Embed` for `astro`.
- `embedOverlay` set to `false` turns it off for websites with a mechanism of their own, such as a CMP. `"overlay": false` in `data/third-party.json` exempts a single server. Both are decided by the user.
- New fields in `data/third-party.json`: `service`, `privacyUrl` and `overlay`. New setting `embedOverviewPage` in every language: a page that always shows the list, such as the privacy policy.
- New texts in `strings`, only needed with overlays: `embedNotice`, `embedPrivacy`, `embedLink`, `embedSwitch`, `embedOverview` and `embedNone`.
- `astro`: values of blocks are now escaped within HTML as well.
- Everything is described under "Overlays" in `skills/create-page/references/embedding.md`.

**Websites:** nothing to do without embeds from others in texts or blocks. Otherwise ask the user once who takes care of them, see the table under "Overlays". With the overlay, add `service` and `privacyUrl` to their servers in `data/third-party.json`, set `loading` to `click`, and translate the new texts into every language. Until this is decided, `astro` stops and names
what is missing. For `astro`: replace `design/nocms/`, and add the rules for `iframe`, `.embed`, `.embed-overview` and `[role="switch"]` from `src/styles/style.css`. For `pure-static-html`: copy `assets/embeds.js` to `design/`, and add the same rules from `assets/style.css`.

## 0.18.0

- New optional module `nocms-search-console`, a plugin of its own in the same marketplace: it compares the data of the Google Search Console with the content of the website, suggests improvements and makes those the user agrees to. Whoever does not install it has nothing of it. See `docs/google-search-console.md` in the repository.
- The check program prints the content of a website as data for such modules, with `--inventory`.

**Websites:** nothing to do.

## 0.17.0

- Archive pages: long overviews of categories, tags and authors can be divided by month or week. The overview shows the newest articles and links to its archive pages, such as `/en/web/2026-12/` or `/en/web/2026-w52/`. There are no numbered pages, so a new article changes only the present month. New setting `overviewArchive`.
- `siteArchive` adds an archive of the whole website, with the articles of all categories by month or week, such as `/en/archive/` and `/en/archive/2026-12/`. Only if the user wants it. It needs `archivePath` in every language, and can be in the navigation with `"archive": true` and in texts with `archive:all`.
- `overviewLimit` says how many of the newest articles an overview shows, or `all`. The user decides it during the setup.
- `sitemapSplit` divides the sitemap by month or week. `sitemap.xml` then names the parts and keeps its address. The check program warns before a sitemap gets too long.
- New texts in `strings`, only needed with archive pages: `archive`, `archiveTitle`, `archiveDescription`, `archiveWeek`, `archiveNewer` and `archiveOlder`, with `siteArchive` also `archiveAll` and `archiveAllDescription`.
- Everything is described in `skills/create-page/references/archives.md`.

**Websites:** ask the user once what overviews should show, see "The decision" in `archives.md`, and store the answer. Until then, everything stays as it is. Only if the user wants archive pages, translate the new texts into every language. For `astro`: replace `design/nocms/`, add `src/templates/archive.astro` and `src/components/Archive.astro`, and use this component in
`category.astro` and `author.astro`, as in the templates of the plugin. With `siteArchive`, a link in the footer as in `Footer.astro` helps visitors to find it. For `pure-static-html`, add the rule for `.archive ul` to `design/style.css`.

## 0.16.1

- Correction for `gcp-simple-firebase`: after an undo, the plan said that nothing had changed, although something else was online. The record now contains the version of every upload, the plan compares it with the one that is online, and warns if they differ.
- Tried out in a preview: an upload with a removed page, undo, and the redirects 302, 307 and 308.

**Websites:** nothing to do. With `gcp-simple-firebase`, the plan says that it could not check the version until the next upload is recorded. After an undo, compare the website with the sources once.

## 0.16.0

- Security rule: HTML, CSS and JavaScript are allowed in the design, but in the text of pages, articles and blocks only if the user expressly asks for it and confirms it. The new field `embeds` stores what was confirmed. Code in pasted, imported or restored texts is no request.
- Before anything from another server is inserted, in the design or in a text, its effect on privacy is checked: which data the provider gets, whether there is a way without it, and whether the privacy policy and the consent tool (CMP) have to be updated. The result is in the new file `data/third-party.json`.
- The check program reports code nobody has confirmed, servers the website contacts without an entry, and what is loaded at once although it should wait for a click or consent. What is still open is a note.
- Both are described in `skills/create-page/references/embedding.md`.

**Websites:** the first check may report code in texts and other servers that were there before. Remove nothing on your own. Explain once what each does and what it means for privacy. Then ask for every piece of code in the texts whether it should stay, and store the confirmation in `embeds`. Enter the other servers in
`data/third-party.json`, with `open` for everything the user has not stated. Suggest a way without them where there is one.

## 0.15.1

- `gcp-simple-firebase` and the routing module `firebase` have been tried out with a real website: the plan Blaze, a preview, two uploads and three domains with certificates. Both say what is still open.
- Removed pages at Firebase: the status 410 through a small service in Cloud Run works. Cloud Run records every request on its own. `GONE.md` says how to exclude this.
- Learned in the test: a project with a billing account is on Blaze at once, a preview leads to the real domains when the language is changed, and the login can expire every day.

**Websites:** nothing to do, and no new upload is needed. If `gone` is already in use, offer once to exclude the request logs of the service, see `routing/firebase/GONE.md`.

## 0.15.0

- Planned publications: an unpublished page or article can go online at a set time. The new field `publishAt` stores it, and the new skill `publish-later` plans, shows, moves and cancels it. The user agrees in advance to exactly this content and what changes because of it. If anything else would change, nothing is uploaded.
- Changes to public pages and articles can be planned as well. The new version waits in `data/planned/`, with the new field `basedOn`, and replaces the public one at its time. The address stays the same.
- Backend modules say with `schedule` whether the server or service can do this without the computer of the user: `sftp` with a job at the hosting, `gcp-simple-firebase` with a job in the Google Cloud and the plan Blaze. Neither has been tried out for real yet. Otherwise, and always as an alternative,
  a scheduled task lets Claude publish at that time.
- The check program names content whose time has passed, checks planned content as if it were already public, and checks a prepared state with `--at <time>`.

**Websites:** nothing to do. A backend module of your own without `schedule` counts as `no`, so Claude publishes at that time. A render module of your own must not generate `data/planned/`.

## 0.14.1

- Corrections to the documentation.

**Websites:** nothing to do.

## 0.14.0

- Country versions of a language, such as `de-de`, `de-at` and `de-ch`, or Spanish for several countries. The user chooses a default version. The others name it in the new field `fallback` of `languages` and show its pages, blocks and texts wherever they have none of
  their own. The new page field `notShownIn` keeps a page out of a country. Described in `country-versions.md`.
- Search engines: a page shown from the default version names the address there as its canonical URL. The default version is also given for the language as a whole in `hreflang`.
- The setup asks for every language whether there should be versions for countries.
- Rules for texts can apply to a language in all countries or to a single country.
- The check program lists all published addresses with `--addresses`, for example to compare them after a change.

**Websites:** nothing changes by itself. Ask once whether the website should continue with one version per language, and explain the three ways under "Add or change" in `skills/create-page/references/country-versions.md` with the addresses that would result:
stay as it is, add countries next to the present language without changing its addresses, or rename the language to a country, which changes all its addresses and needs redirects. If the user wants to stay, do not ask again with later updates. With `render: astro`, `design/nocms/` is replaced and has a new file, `regions.mjs`.

## 0.13.0

- Rules for texts: `config/editorial/` holds what the user wants for style, wording and structure, by language, kind of text (new field `textType`) and author. The more specific rule wins. The files are written in the language of the texts. NoCMS itself brings only
  a few basics, collected in `skills/editorial/references/writing.md` from several skills.
- New skill `editorial`: imports style guides and rules from people and other tools, puts every rule in the right place, and asks when a new rule should apply. It never makes up rules.
- New skill `review-text` with the agent `text-reviewer`: before a text is published, an independent agent reads it that does not know the conversation and can change nothing. It checks the rules, the language and the quality. The result never prevents publishing.
- Rules for countries are not possible yet, unless the key of a language contains the country.

**Websites:** nothing changes without `config/editorial/`, except that texts are read by the agent before they are published. If `config/rules.md` contains rules on how texts are written, they still apply. Offer to move them to `config/editorial/<language>/`, in the language of the texts, and ask
for every rule without a language which ones it is meant for.

## 0.12.0

- One image for the whole website: `defaultImage` in `data/site.json` names an image, such as a logo, that social networks and chats show for every shared page without an image of its own. This includes overview pages, which had none so far. It is
  not visible on the pages. The structured data names it too, as `image` of articles and as `primaryImageOfPage` of all other pages. Both render modules follow it, and the check program checks it. With it, articles without a lead image are no longer a note.

**Websites:** pages of the type `page` with a `leadImage` now get a `WebPage` in the structured data, so generate the website again. Nothing else changes without `defaultImage`. Offer it once, in one sentence, if pages have no image. With Astro, `design/nocms/` is replaced as usual. If a template of the website already adds such an image, or pages have a `leadImage`
only for this purpose, offer to replace this with `defaultImage`.

## 0.11.0

- The overview pages of categories and tags can be changed: `overviews` in `config/layouts.json` says which ones show no dates or no abstracts, and in which order the articles are: by date, by title, as in the main navigation, or in an order the
  user names. The user decides, and if several entries contradict each other, Claude asks. Both render modules follow it, and the check program checks it.

**Websites:** nothing changes without `overviews`. With Astro, `design/nocms/` is replaced as usual. Before using `overviews`, take over the conditions for `article.date` and `article.abstract` from `design/src/components/ArticleList.astro`. If a
template of the website already sorts an overview or hides dates in it, offer to replace this with `overviews`.

## 0.10.0

- Several layouts for one website: the user chooses the elements of each layout, and Claude explains what is possible and gives advice. `config/layouts.json` says which pages get which layout, by type, category, tag, author, language or an own field.
  If this is not clear for a page, it is not generated and Claude asks. A standard layout for all others is possible. The check program lists the layout of every page with `--layouts`.

**Websites:** generate the whole website once. With Astro, `design/nocms/` is replaced as usual. With `pure-static-html`, bring the templates in `design/` in line with its `RENDER.md` first. For a render module of your own,
compare "Rules for modules" in the README of the render modules. Nothing changes without own layouts. If pages already use `template`, this keeps working. Offer the user to describe these templates as layouts in `config/layouts.json`, with elements and criteria the user confirms.

## 0.9.0

- New backend module `gcp-simple-firebase`: uploads the website to Firebase Hosting in the Google Cloud, with a plan beforehand, a preview if wanted, and the way back to an earlier release. The domain stays with its provider. During
  the setup, the user chooses the plan: Spark is free and switches the website off above its limits, Blaze charges for what exceeds them.
- New routing module `firebase` for it. Firebase knows only the redirects 301 and 302, so 308 becomes 301 and 307 becomes 302. The status 410 is possible with Blaze through a small service, otherwise removed pages answer with 404. The
  setup says so.
- Both modules follow the documentation of Firebase and have not been tried out with a real project yet. `TESTING.md` of the backend module names the open tests, and how the results get back into the plugin.
- The new setting `authorPages` in `data/site.json` turns off the pages of authors. Articles still name them, without a link.
- Header, navigation, footer and the width of the page are now expressly the same on all pages, with every render module. Templates of their own only change the content in between, unless the user wants something else. The check
  looks at it.
- The files Astro creates in `design/.astro/` are ignored by Git.
- JSON Schemas for all data formats in `agent/schemas/`, for editors, programs and other agents. Modules have theirs in their own directory. A test keeps them in line with the descriptions.
- Every check of an article includes its quality as Google describes it: own contribution, experience, completeness, trust. The result is an assessment with at most three suggestions. It never prevents publishing.
- A routing module can state that a kind of rule depends on a setting. The check program then mentions affected rules if the setting is missing.

**Websites:** with Astro, `design/nocms/` is replaced as usual. Add `.astro/` to `design/.gitignore`. To use `authorPages`, take over the condition for `author.href` from `article.astro`. The first check may find
pages whose header, footer or width differ from the others.

## 0.8.0

- A website can have several domains, in the new setting `domains`. Either another domain leads to the website, for example `example.de` to the German pages at `example.com`, or one or more languages are at a domain of their
  own, with their own start page, sitemap and feeds. The setup asks for it and explains the consequences.
- Every page has exactly one main address, the one at the domain of its language. It is used for the canonical URL, the links between languages, the structured data and the sitemap.
- Languages at a domain of their own are generated in `www-domains/<host>/`. The backend modules state with `domains` whether they can deliver them, the routing modules with `other domains` whether addresses at the wrong
  domain lead to the right one. `sftp` uploads each domain as a target of its own, and `htaccess` contains the redirects between the domains.
- The check program covers all domains.

**Websites:** nothing changes with one domain. Ask once whether there are further domains for the website. With Astro, `design/nocms/` is replaced as usual. Modules in `config/backend/` and `config/routing/` can state the new
values. Without them, they count as `no`.

## 0.7.0

- The checks have a program. It compares settings, metadata, addresses, language versions, blocks and the complete output with the sources, in seconds and equally thorough every time. Claude reads fewer instructions and
  concentrates on what needs judgement, such as content and comprehensible texts. The program changes nothing, needs no packages, and is used if Node.js 18 or newer is on the computer. Without it, Claude checks everything as before.
- Together with the whole website, links to other websites are checked as well.
- The items of the checklists have names, which the report of the program uses.

**Websites:** nothing to do. The first check may find mistakes that were overlooked so far.

## 0.6.1

- Claude reads fewer instructions for each task: the data format, the setup of a new website and the descriptions of the modules are divided, and rarely needed parts are read only when they matter. The rules are the same.
- The release archives contain the file `.gitignore` of the render module `astro`.

**Websites:** nothing to do.

## 0.6.0

- New render module `astro`: a program generates the pages instead of Claude, with the same content, addresses and metadata as `pure-static-html`. The layout consists of components in `design/`, with JavaScript only where the
  user wants it. It needs Node.js and some packages. Claude checks what is missing and says what to do. During the setup, Claude asks which way fits.
- Pages and articles can name a `template`, a layout of their own in `design/`, for example for a product page. Works with both render modules.
- Both render modules can create a page for unknown addresses, if the hosting delivers one.
- The history leaves out `node_modules/`.

**Websites:** translate the new texts `notFound` and `notFoundText` into the `strings` of every language. Everything else stays as it is, also the render module. Mention that a page for unknown addresses is possible: if the
user knows which file the hosting delivers for them, often `404.html`, enter it as `errorPage` in `backendSettings`. A backend module in `config/backend/` states it itself. To change to Astro, say "Switch the website to Astro".

## 0.5.0

- The top level `/` of a website always has content: the start page of the primary language, instead of a page that only forwards. The same page stays at `/<language>/`. The canonical URL is `/`.
- The new setting `rootPage` allows exceptions: `copy` keeps `/<language>/` as the canonical URL, `redirect` only forwards as before and needs the explicit consent of the user.
- With several languages, the user decides which one is the primary language. Claude always asks.

**Websites:** add `rootPage` with `primary`. With several languages, ask whether `defaultLanguage` really is the primary language. Then generate the whole website. The start page of this language stays available at its
old address, but its canonical URL changes from `/<language>/` to `/`, also in links, the sitemap and `hreflang`. Tell the user before. If they want to keep the old canonical URL, use `copy`. That the website only forwarded so far
is no consent to `redirect`. With the routing module `htaccess`, redirects to this start page change as well. `design/redirect.html` is still needed for forwarding pages.

## 0.4.0

- New kind of module: routing modules decide how redirects take effect on the server, separately from the upload. `pages` creates forwarding pages as before, `htaccess` writes rules for Apache servers, `manual` helps the
  user to enter them. A website can have its own in `config/routing/`, for example for the API of a provider.
- `data/redirects.json` can store a `status`: temporary redirects, and 410 for content that was removed on purpose. When published content is removed, Claude asks for a replacement and otherwise stores a 410.
- Rules are always stored, even if the server cannot implement them. Claude says what works and what does not. The new setting `routingNotices` decides whether this happens with every change (`always`) or only
  once (`once`).
- The rules for `.htaccess` moved from the backend module `sftp` to the routing module `htaccess`, so that other backend modules can use them as well. `sftp` can change a part of any file on the server.
- During the setup of `htaccess`, Claude offers to read an existing `.htaccess` and to take over the redirects that fit. The file itself stays as it is.
- Backend modules state `serverFiles` instead of `redirects`.

**Websites:** add `routing`, and `routingNotices` with `always` unless the user wants `once`. Give the overview of what works. Which value `routing` gets:

- `backendSettings` contains `htaccess`: remove this setting. If it was `true`, use `htaccess`, which keeps the rules on the server as they are. Offer to read what is in the
  `.htaccess` outside of the part of NoCMS. Otherwise use `pages`.
- A backend module in `config/backend/` states `redirects` with the value `server`: leave `routing` out for now, and everything keeps working. Offer to move this part to a routing module of its own in
  `config/routing/`. After that, set `routing`, replace `redirects` by `serverFiles` in the backend module.
- Otherwise: `pages`, which is what the website did before. If a module in `config/backend/` states `redirects` with the value `output`, replace this line by `serverFiles`.

Existing entries in `data/redirects.json` stay valid. For content that was removed earlier, there are no rules. Offer to add a 410 only if the user still knows the addresses, or the history contains them.

## 0.3.1

- `sftp` forgets files that someone else has deleted on the server. A file of the user that later gets the same name is no longer suggested for deletion.
- Every backend module suggests a directory of its own for records and backups, such as `deploy/sftp`, so that several modules do not get in each other's way.
- After an upload, `sftp` checks that the place the user has chosen for records and backups cannot be reached online.
- Claude explains how to prepare the login for `sftp` step by step, for the computer and the hosting of the user.
- The description says more clearly what NoCMS is: a CMS framework, not a finished system with a layout of its own.
- New guides in the repository on going online, languages and settings, and a longer README.

**Websites:** nothing to do. A place that is already set in `storage` stays as it is.

## 0.3.0

- New backend module `sftp`: uploads the website to any hosting with SFTP. It shows beforehand what is new, would be overwritten or deleted, and overwrites and deletes only with separate consent. During the
  setup, it asks where records and backups are kept.
- Backend modules describe what has to be achieved. Which tool is used is decided on the computer of the user.

**Websites:** nothing to do. To use the module, say "Upload the website with SFTP from now on". Backend modules of your own in `config/backend/` keep working. If they require a particular program, consider
describing the task instead.

## 0.2.0

- Links to other websites open in a new tab. The new setting `externalLinksNewTab` in `data/site.json` turns this off.

**Websites:** add `externalLinksNewTab` with `true` and generate the whole website. This changes the behavior of existing links, so tell the user. If they
want links to open in the same tab as before, use `false`. If links to other websites are written directly in `design/`, name them and offer to adjust them.

## 0.1.1

- `setup` asks in plain words how earlier versions of the content are kept, explains the consequences, and notices a Git repository that begins further up.

**Websites:** nothing to do. If `store` is `files` although the website is in a Git repository, `history` can change it.

## 0.1.0

First version.

**Websites:** nothing to do.
