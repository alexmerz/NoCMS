# New website

1. **Look around.** The directory should be empty or contain only things that do not collide. Otherwise name them and ask. Find out with `git rev-parse --show-toplevel` whether it is in a
   Git repository. The repository can also begin in a directory further up.
2. **Ask** for what is still missing, all at once and with your suggestions:

   | Question | Suggestion |
   | --- | --- |
   | Name and topic of the website, in one sentence | – |
   | Domain | If it is not known yet, use `https://example.com` and say that the website must not go online like this |
   | Further domains for the same website, such as `example.de` next to `example.com`, and what visitors should see there | None. If there are any, see "Several domains" below |
   | Languages. With several: which one is the primary language, shown at the address of the website itself | The language of the user. With several languages, the primary one always needs an answer |
   | For each language: one version for all countries, or versions for several countries, such as Germany, Austria and Switzerland? With several: which one is the default version | One for all countries. See "Countries" below |
   | Publisher: organization or person | – |
   | First author, with one sentence about them | An organization such as the editorial team, if nobody should be named |
   | Editors, if several people work on the website | Leave out if there is only the user |
   | How the pages are made | See "How the pages are made" below |
   | How the website gets to the web server | The user copies the finished files themselves |
   | How earlier versions of the content are kept | See "Earlier versions" below |
   | What happens to old addresses, and how often Claude should say that something does not work | See "Old addresses" below |
   | Long overviews: archive pages by month or week? If not: only the newest articles, or all of them? Also an archive of the whole website? | No archive pages, the newest 20, no archive of the whole website. Always needs an answer, see `${CLAUDE_PLUGIN_ROOT}/skills/create-page/references/archives.md` |
   | An image for the whole website, such as a logo, shown when somebody shares a page (`defaultImage`) | Leave out if there is none yet. It can be added at any time |
   | Rules for texts, such as a style guide or the form of address | Leave out if there are none. NoCMS brings none of its own. They can be imported at any time with the `editorial` skill |
   | Text for the start page | The sentence about the topic |

   Decide the following yourself and only name it: time zone of the system,
   `urlStyle` `directory` if the backend supports it, and a default category "General" in the languages of the website.
   Ask about the purpose and the consequences, never only about the name of a module or a setting. "Which store module, `files` or `git`?" is a question nobody can answer who does not
   know NoCMS. You may add the name in brackets. Do the same in the summary and the report.
3. **Show a summary** and ask whether it is right, unless the user has already given all the answers in the request. It always contains how earlier versions are kept.
4. **Create** `data/authors/`, `data/pages/<language>/`, `data/media/`, `design/`, `reports/` and `www-public/`, and copy the templates:
   - `../assets/site.json` → `data/site.json`
   - `../assets/categories.json` → `data/categories.json`
   - `../assets/author.json` → `data/authors/<id>.json`
   - `../assets/editors.json` → `config/editors.json`, only if there are editors

   Replace all placeholders in capital letters. Enter the version from `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json` as `pluginVersion`. Follow the setup in the `RENDER.md` of the render module.
5. **Create the start page** `data/pages/<language>/index.md` in every language. Country versions with a `fallback` need one only if the user has a text for it. It is `published`, because a website needs one. That of the primary
   language is also what visitors see at the domain itself, without a language in the address. Leave `rootPage` at `primary` unless the user wants something else, see "The top level" in
   `${CLAUDE_PLUGIN_ROOT}/skills/create-page/references/addresses.md`.
6. **Generate** with the `render` skill and check with `check-page`.
7. **Do the setup** of the store module, the backend module and the routing module.
8. **Report** the settings, what you decided yourself, and what is still open before the website can go online, such as the domain or legal pages. Suggest a next
   step, such as the first article.

## Countries

Always ask, also with a single language, because the answer decides the addresses, and changing them later needs redirects for all of them: "Is one German version enough for all readers, or do you want versions of their own for Germany,
Austria and Switzerland, for example with other prices, contacts or words?" Name countries that fit the language, for Spanish for example Spain, Mexico and Argentina.

- **One for all:** the key is the language alone, such as `de`. Countries can be added later without changing these addresses.
- **Several countries:** read `${CLAUDE_PLUGIN_ROOT}/skills/create-page/references/country-versions.md`. Always ask which version is the default, and explain: its texts are shown wherever a country has none. Then ask whether the default version is for its
  country (`/de-de/`) or for all other countries as well (`/de/`), and whether countries have domains of their own.

Show the addresses that result from it in the summary.

## Several domains

Ask in plain words, and only if there is more than one domain: "Should `example.de` lead to the German pages at `example.com`, or should the German pages be at `example.de` itself?" Read
`${CLAUDE_PLUGIN_ROOT}/skills/create-page/references/domains.md`, suggest that it leads there (`redirect`) unless something speaks for the other way, and explain which address search engines will see for each language.
Clarify it before the website goes online, because changing it later changes addresses. Find out what the hosting and the provider of the domains can do. Store the wish in any case, and say what does not take effect yet.

## How the pages are made

The render modules and when to suggest which one are under "Choosing" in `${CLAUDE_PLUGIN_ROOT}/render/README.md`. If the user does not answer, use the default. If the `RENDER.md` of the module has a section "What it needs", follow it
before creating anything.

## Earlier versions

NoCMS remembers every change to texts, images, design and settings, so that the user can see what was changed and get an earlier version back. This is about the **content**, not about uploading the
website and not about the notes on changes that visitors see. Say this in one sentence before asking.

What to suggest is under "Choosing" in `${CLAUDE_PLUGIN_ROOT}/store/README.md`.

If the user leaves the choice to you or does not answer this point, use the suggestion and name it with its consequence in the report. It can be changed later without losing the old history.

## Old addresses

When a page moves or disappears later, its old address should lead to the new one, or say that the content is gone. NoCMS always remembers what should happen. What the server really does depends on the hosting. Ask
two things in plain words, the first one only if the hosting is known:

- **How it is done.** Suggest `pages`, which works everywhere: "Visitors who use an old address are forwarded by a small page." If the user knows that their hosting can do more, for example because it is an Apache server or
  offers redirects as a setting or through an API, name what would be better with it and use the `deploy` skill.
  If the domain already has a website, its server can contain redirects that should not get lost. Offer to read them if "Existing rules" in `${CLAUDE_PLUGIN_ROOT}/routing/README.md` names a way, after the pages they lead to
  have been created.
- **How often Claude should mention limits** (`routingNotices`). Give the overview from `${CLAUDE_PLUGIN_ROOT}/routing/README.md` first, in two or three sentences. Then: "Should I also remind you each time a change is
  affected by this, or is this one time enough?" Suggest each time (`always`), and use it if the user does not answer.
