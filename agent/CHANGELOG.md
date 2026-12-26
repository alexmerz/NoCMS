# Changelog

Every version has a section. "Websites" says what existing websites need. The `setup` skill reads it after an update.

A new version needs a new `version` in `.claude-plugin/plugin.json`. Without it, installed plugins are not updated. If the data format changes so that older
versions can no longer read it, `formatVersion` goes up as well, and "Websites" describes the conversion.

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
