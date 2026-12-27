# Changelog

Every version has a section. "Websites" says what existing websites need. The `setup` skill reads it after an update.

A new version needs a new `version` in `.claude-plugin/plugin.json`. Without it, installed plugins are not updated. If the data format changes so that older
versions can no longer read it, `formatVersion` goes up as well, and "Websites" describes the conversion.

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
