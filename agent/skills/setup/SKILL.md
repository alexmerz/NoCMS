---
name: setup
description: Sets up a new NoCMS website and changes its basic settings later. Use it when the user wants to start a website, enter or change its name, domain, publisher, time zone or modules, manage the editors who work on it, or bring an existing website up to date after an update of the plugin. Not for content (create-page), own fields and rules (customize) or uploading (deploy).
---

# Set up a website

Talk to the user in their language and in plain words. They do not need to know files or field names. Never invent names, addresses or details about people or the
publisher. Settings are described in `${CLAUDE_PLUGIN_ROOT}/skills/create-page/references/data-format.md`, editors in
[references/editors.md](references/editors.md).

First look for `data/site.json` in the working directory and below. If there is none, set up a new website. If there is one, change that one. Never put a second website into
the directory of an existing one.

## New website

1. **Look around.** The directory should be empty or contain only things that do not collide. Otherwise name them and ask. Find out with `git rev-parse --show-toplevel` whether it is in a
   Git repository. The repository can also begin in a directory further up.
2. **Ask** for what is still missing, all at once and with your suggestions:

   | Question | Suggestion |
   | --- | --- |
   | Name and topic of the website, in one sentence | – |
   | Domain | If it is not known yet, use `https://example.com` and say that the website must not go online like this |
   | Languages. With several: which one is the primary language, shown at the address of the website itself | The language of the user. With several languages, the primary one always needs an answer |
   | Publisher: organization or person | – |
   | First author, with one sentence about them | An organization such as the editorial team, if nobody should be named |
   | Editors, if several people work on the website | Leave out if there is only the user |
   | How the pages are made | See "How the pages are made" below |
   | How the website gets to the web server | The user copies the finished files themselves |
   | How earlier versions of the content are kept | See "Earlier versions" below |
   | What happens to old addresses, and how often Claude should say that something does not work | See "Old addresses" below |
   | Text for the start page | The sentence about the topic |

   Decide the following yourself and only name it: time zone of the system,
   `urlStyle` `directory` if the backend supports it, and a default category "General" in the languages of the website.
   Ask about the purpose and the consequences, never only about the name of a module or a setting. "Which store module, `files` or `git`?" is a question nobody can answer who does not
   know NoCMS. You may add the name in brackets. Do the same in the summary and the report.
3. **Show a summary** and ask whether it is right, unless the user has already given all the answers in the request. It always contains how earlier versions are kept.
4. **Create** `data/authors/`, `data/pages/<language>/`, `data/media/`, `design/`, `reports/` and `www-public/`, and copy the templates:
   - `assets/site.json` → `data/site.json`
   - `assets/categories.json` → `data/categories.json`
   - `assets/author.json` → `data/authors/<id>.json`
   - `assets/editors.json` → `config/editors.json`, only if there are editors

   Replace all placeholders in capital letters. Enter the version from `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json` as `pluginVersion`. Follow the setup in the `RENDER.md` of the render module.
5. **Create the start page** `data/pages/<language>/index.md` in every language. It is `published`, because a website needs one. That of the primary
   language is also what visitors see at the domain itself, without a language in the address. Leave `rootPage` at `primary` unless the user wants something else, see "The top level" in
   `${CLAUDE_PLUGIN_ROOT}/skills/create-page/references/addresses.md`.
6. **Generate** with the `render` skill and check with `check-page`.
7. **Do the setup** of the store module, the backend module and the routing module.
8. **Report** the settings, what you decided yourself, and what is still open before the website can go online, such as the domain or legal pages. Suggest a next
   step, such as the first article.

### How the pages are made

| Situation | Suggest | Explain |
| --- | --- | --- |
| A small website, or nothing is known | `pure-static-html` | "I write the pages directly. Nothing has to be installed." |
| Many articles are expected, pages need very different layouts, such as a product website, or single parts need JavaScript | `astro` | "A program makes the pages, which is faster and always gives the same result. It needs Node.js and some packages on your computer. I check what is missing and tell you what to do." |

Texts and addresses are the same with both, and changing later is possible. If the user does not answer, use `pure-static-html`. For `astro`, look at "What it needs" in its `RENDER.md` before creating anything.

### Earlier versions

NoCMS remembers every change to texts, images, design and settings, so that the user can see what was changed and get an earlier version back. This is about the **content**, not about uploading the
website and not about the notes on changes that visitors see. Say this in one sentence before asking.

| Situation | Suggest | Explain |
| --- | --- | --- |
| The directory is in a Git repository | `git` | "Your folder is in a Git repository. I would keep earlier versions there, as commits." NoCMS commits only the files of the website and never pushes on its own. If the repository has a remote: everyone with access to it can also read drafts and earlier versions once they are pushed |
| No Git repository | `files` | "I would keep copies in the folder `history/`." Nothing has to be installed, but the folder grows with every change |

If the user leaves the choice to you or does not answer this point, use the suggestion and name it with its consequence in the report. If they choose `files` within a Git repository, follow them, and mention that
Git then contains every earlier version twice. It can be changed later without losing the old history.

### Old addresses

When a page moves or disappears later, its old address should lead to the new one, or say that the content is gone. NoCMS always remembers what should happen. What the server really does depends on the hosting. Ask
two things in plain words, the first one only if the hosting is known:

- **How it is done.** Suggest `pages`, which works everywhere: "Visitors who use an old address are forwarded by a small page." If the user knows that their hosting can do more, for example because it is an Apache server or
  offers redirects as a setting or through an API, name what would be better with it and use the `deploy` skill.
  If the domain already has a website on an Apache server, its `.htaccess` can contain redirects that should not get lost. Offer to read it, as described in
  `${CLAUDE_PLUGIN_ROOT}/routing/htaccess/ROUTING.md`, after the pages it leads to have been created.
- **How often Claude should mention limits** (`routingNotices`). Give the overview from `${CLAUDE_PLUGIN_ROOT}/routing/README.md` first, in two or three sentences. Then: "Should I also remind you each time a change is
  affected by this, or is this one time enough?" Suggest each time (`always`), and use it if the user does not answer.

## Change settings

Sync with the store module before and record afterwards, as described in the `create-page` skill. Generate the whole website with the `render` skill unless only editors or
`routingNotices` changed.

| Change | Also necessary |
| --- | --- |
| Name, publisher, time zone | Texts that contain the old name: name them and ask |
| Domain | See below |
| Primary language, or what is at the top level `/` | "The top level" in `${CLAUDE_PLUGIN_ROOT}/skills/create-page/references/addresses.md`. Explain what changes, and ask |
| Author, language, navigation | Use the `create-page` skill |
| Render module | Use the `render` skill |
| Store module | Use the `history` skill |
| Backend module | Use the `deploy` skill |
| How redirects and removed addresses take effect | Use the `deploy` skill |
| How often limits of redirects are mentioned | Nothing. Only change `routingNotices` |
| Editors | [references/editors.md](references/editors.md) |

**Domain:** `baseUrl` is part of every page, the sitemap and the feeds.

1. Look for the old address in `canonical`, in links in the text, in `data/authors/`, blocks and `config/`. Show what refers to this website and change it together with `baseUrl`. Leave alone what
   refers to something else.
2. Generate the whole website and make sure that the old address is no longer in the output.
3. If the website was already online at the old address, say that the old domain has to redirect every address to the same path on the new one, with the status 301, and should stay
   registered. This is the job of the hosting of the old domain, not of `data/redirects.json`. Search engines should be told about the move, for Google in the Search Console.

## After an update of the plugin

An update never changes the website by itself. `pluginVersion` in `data/site.json` says with which version the website was last brought in line. If it is lower than the version of the plugin, or missing:

1. Read the entries of [CHANGELOG.md](../../CHANGELOG.md) since that version, in particular "Websites".
2. Compare, even if the changelog names nothing:
   - `strings` of every language with those the render module needs. Translate missing ones.
   - `data/site.json` with `assets/site.json`: missing settings get the value that keeps the previous behavior, unless the changelog names another one.
   - With the render module `astro`: `design/nocms/` and the versions of the packages, as described under "After an update of the plugin" in its `RENDER.md`. This directory belongs to the plugin and is replaced.
   - `design/` with the templates of the render module: missing files, placeholders, and CSS rules for classes the module outputs.
   - `config/backend/` and `config/routing/` with the modules of the plugin. If a name is in both, the local one hides the one of the plugin. Compare them, including the names of the settings. Suggest
     removing the local one and adjusting `backendSettings` or `routingSettings`, and name what only the local one can do. Keep it if the user wants to continue developing it.
3. Show what you would add and why. **Never overwrite `design/`**, except for `design/nocms/`: add only what is missing, and keep everything the user has changed. If it is unclear whether something was removed on purpose, ask.
4. After confirmation, change it, set `pluginVersion`, generate the whole website, check and record.

If only strings are missing, or nothing at all, no confirmation is needed: do it and report it. Removing a local module always needs one.
