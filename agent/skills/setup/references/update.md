# After an update of the plugin

An update never changes the website by itself. `pluginVersion` in `data/site.json` says with which version the website was last brought in line. If it is lower than the version of the plugin, or missing:

1. Read the entries of [CHANGELOG.md](../../../CHANGELOG.md) since that version, in particular "Websites".
2. Compare, even if the changelog names nothing:
   - `strings` of every language with those the render module needs. Translate missing ones, but those beginning with `archive` only if the website has archive pages, and those beginning with `embed` only with overlays.
   - `data/site.json` with `../assets/site.json`: missing settings get the value that keeps the previous behavior, unless the changelog names another one.
   - If the `RENDER.md` of the render module has a section "After an update of the plugin", follow it. It can name files in `design/` that belong to the plugin and are replaced.
   - `design/` with the templates of the render module: missing files, placeholders, and CSS rules for classes the module outputs.
   - `config/backend/` and `config/routing/` with the modules of the plugin. If a name is in both, the local one hides the one of the plugin. Compare them, including the names of the settings. Suggest
     removing the local one and adjusting `backendSettings` or `routingSettings`, and name what only the local one can do. Keep it if the user wants to continue developing it.
   - Overviews: if `overviewLimit` is missing, ask the questions under "The decision" in `${CLAUDE_PLUGIN_ROOT}/skills/create-page/references/archives.md` once, and store the answer, also if everything stays as it is (`all`).
   - Languages: if two entries are versions of the same language, such as `pt` and `pt-br`, and none has a `fallback`, ask which one is the default version, see `${CLAUDE_PLUGIN_ROOT}/skills/create-page/references/country-versions.md`.
3. Show what you would add and why. **Never overwrite `design/`**, except for what the render module names as belonging to the plugin: add only what is missing, and keep everything the user has changed. If it is unclear whether something was removed on purpose, ask.
4. After confirmation, change it, set `pluginVersion`, generate the whole website, check and record.

If only strings are missing, or nothing at all, no confirmation is needed: do it and report it. Removing a local module always needs one.
