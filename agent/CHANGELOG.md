# Changelog

Every version has a section. "Websites" says what existing websites need. The `setup` skill reads it after an update.

A new version needs a new `version` in `.claude-plugin/plugin.json`. Without it, installed plugins are not updated. If the data format changes so that older
versions can no longer read it, `formatVersion` goes up as well, and "Websites" describes the conversion.

## 0.1.1

- `setup` asks in plain words how earlier versions of the content are kept, explains the consequences, and notices a Git repository that begins further up.

**Websites:** nothing to do. If `store` is `files` although the website is in a Git repository, `history` can change it.

## 0.1.0

First version.

**Websites:** nothing to do.
