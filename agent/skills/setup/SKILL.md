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

1. **Look around.** The directory should be empty or contain only things that do not collide. Otherwise name them and ask. Note whether it is in a Git repository.
2. **Ask** for what is still missing, all at once and with your suggestions:

   | Question | Suggestion |
   | --- | --- |
   | Name and topic of the website, in one sentence | – |
   | Domain | If it is not known yet, use `https://example.com` and say that the website must not go online like this |
   | Languages and the default language | The language of the user |
   | Publisher: organization or person | – |
   | First author, with one sentence about them | An organization such as the editorial team, if nobody should be named |
   | Editors, if several people work on the website | Leave out if there is only the user |
   | Hosting | Backend module `manual` |
   | Text for the start page | The sentence about the topic |

   Decide the following yourself and only name it: time zone of the system, store module `files`, or `git` if the directory is in a Git repository, the only render module,
   `urlStyle` `directory` if the backend supports it, and a default category "General" in the languages of the website. If there are several render modules, ask.
3. **Show a summary** and ask whether it is right, unless the user has already given all the answers in the request.
4. **Create** `data/authors/`, `data/pages/<language>/`, `data/media/`, `design/`, `reports/` and `www-public/`, and copy the templates:
   - `assets/site.json` → `data/site.json`
   - `assets/categories.json` → `data/categories.json`
   - `assets/author.json` → `data/authors/<id>.json`
   - `assets/editors.json` → `config/editors.json`, only if there are editors

   Replace all placeholders in capital letters. Enter the version from `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json` as `pluginVersion`. Follow the setup in the `RENDER.md` of the render module.
5. **Create the start page** `data/pages/<language>/index.md` in every language. It is `published`, because a website needs one.
6. **Generate** with the `render` skill and check with `check-page`.
7. **Do the setup** of the store module and of the backend module.
8. **Report** the settings, what you decided yourself, and what is still open before the website can go online, such as the domain or legal pages. Suggest a next
   step, such as the first article.

## Change settings

Sync with the store module before and record afterwards, as described in the `create-page` skill. Generate the whole website with the `render` skill unless only editors changed.

| Change | Also necessary |
| --- | --- |
| Name, publisher, time zone | Texts that contain the old name: name them and ask |
| Domain | See below |
| Author, language, navigation | Use the `create-page` skill |
| Render module | Use the `render` skill |
| Store module | Use the `history` skill |
| Backend module | Use the `deploy` skill |
| Editors | [references/editors.md](references/editors.md) |

**Domain:** `baseUrl` is part of every page, the sitemap and the feeds.

1. Look for the old address in `canonical`, in links in the text, in `data/authors/`, blocks and `config/`. Show what refers to this website and change it together with `baseUrl`. Leave alone what
   refers to something else.
2. Generate the whole website and make sure that the old address is no longer in the output.
3. If the website was already online at the old address, say that the old domain has to redirect every address to the same path on the new one, with the status 301, and should stay
   registered. This is the job of the backend or the hosting. Search engines should be told about the move, for Google in the Search Console.

## After an update of the plugin

An update never changes the website by itself. `pluginVersion` in `data/site.json` says with which version the website was last brought in line. If it is lower than the version of the plugin, or missing:

1. Read the entries of [CHANGELOG.md](../../CHANGELOG.md) since that version, in particular "Websites".
2. Compare, even if the changelog names nothing:
   - `strings` of every language with those the render module needs. Translate missing ones.
   - `data/site.json` with `assets/site.json`: missing settings get the value that keeps the previous behavior.
   - `design/` with the templates of the render module: missing files, placeholders, and CSS rules for classes the module outputs.
   - `config/backend/` with the modules of the plugin. If a name is in both, the local one hides the one of the plugin. Compare them, including the names of the settings. Suggest
     removing the local one and adjusting `backendSettings`, and name what only the local one can do. Keep it if the user wants to continue developing it.
3. Show what you would add and why. **Never overwrite `design/`:** add only what is missing, and keep everything the user has changed. If it is unclear whether something was removed on purpose, ask.
4. After confirmation, change it, set `pluginVersion`, generate the whole website, check and record.

If only strings are missing, or nothing at all, no confirmation is needed: do it and report it. Removing a local module always needs one.
