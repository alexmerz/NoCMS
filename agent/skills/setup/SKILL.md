---
name: setup
description: Sets up a new NoCMS website and changes its basic settings later. Use it when the user wants to start a website, enter or change its name, domain, publisher, time zone or modules, manage the editors who work on it, or bring an existing website up to date after an update of the plugin. Not for content (create-page), own fields and rules (customize) or uploading (deploy).
---

**In Codex**, resolve the `CLAUDE_PLUGIN_ROOT` placeholder in all instructions and commands to the absolute path of `../..` from this installed skill directory. Quote paths and keep the website as the working directory.

# Set up a website

Talk to the user in their language and in plain words. They do not need to know files or field names. Never invent names, addresses or details about people or the
publisher. Settings are described in `${CLAUDE_PLUGIN_ROOT}/skills/create-page/references/site-settings.md`, editors in
[references/editors.md](references/editors.md).

First look for `data/site.json` in the working directory and below. If there is none, set up a new website as described in [references/new-website.md](references/new-website.md). If there is one, change that one. To bring it up to date after an update of the plugin, follow
[references/update.md](references/update.md). Never put a second website into
the directory of an existing one.

## Change settings

Sync with the store module before and record afterwards, as described in the `create-page` skill. Generate the whole website with the `render` skill unless only editors or
`routingNotices` changed.

| Change | Also necessary |
| --- | --- |
| Name, publisher, time zone | Texts that contain the old name: name them and ask |
| Domain | See below |
| Further domains, or a language at a domain of its own | "Change domains" in `${CLAUDE_PLUGIN_ROOT}/skills/create-page/references/domains.md` |
| Primary language, or what is at the top level `/` | "The top level" in `${CLAUDE_PLUGIN_ROOT}/skills/create-page/references/addresses.md`. Explain what changes, and ask |
| Versions of a language for countries, such as German for Austria | "Add or change" in `${CLAUDE_PLUGIN_ROOT}/skills/create-page/references/country-versions.md`. Addresses can change, so explain the ways and ask |
| How many articles overviews show, archive pages by month or week, an archive of the whole website, a divided sitemap | `${CLAUDE_PLUGIN_ROOT}/skills/create-page/references/archives.md`. Addresses can disappear, so explain and ask |
| Author, language, navigation | Use the `create-page` skill |
| Render module | Use the `render` skill |
| Store module | Use the `history` skill |
| Backend module | Use the `deploy` skill |
| Data of the Google Search Console | The skill of the optional plugin `nocms-google-search-console`, from the same marketplace. Install it only if the user wants it |
| Data of the Bing Webmaster Tools | The same with `nocms-bing-webmaster-tools` |
| How redirects and removed addresses take effect | Use the `deploy` skill |
| How often limits of redirects are mentioned | Nothing. Only change `routingNotices` |
| Editors | [references/editors.md](references/editors.md) |

**Domain:** `baseUrl` is part of every page, the sitemap and the feeds.

1. Look for the old address in `canonical`, in links in the text, in `data/authors/`, blocks and `config/`. Show what refers to this website and change it together with `baseUrl`. Leave alone what
   refers to something else.
2. Generate the whole website and make sure that the old address is no longer in the output.
3. If the website was already online at the old address, say that the old domain has to redirect every address to the same path on the new one, with the status 301, and should stay
   registered. This is the job of the hosting of the old domain, not of `data/redirects.json`. Search engines should be told about the move, for Google in the Search Console.
