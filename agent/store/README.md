# Store modules

A store module describes how the sources of a website are kept, so that changes can be traced and earlier
states restored. The skills say what is recorded and when. The module says how and where.

A website selects its module with `store` in `data/site.json`. The value is the name of a directory here.

| Module | Needs | Suitable for |
| --- | --- | --- |
| [files](files/STORE.md) | Only a file system | Default, works everywhere |
| [git](git/STORE.md) | Git and a repository | Websites already kept in Git, or with several editors |

## Working copy

Skills and render modules always work with the files in `data/`, `design/` and `config/`, whatever the module
is. A module that keeps the content elsewhere, such as in a database, loads it into these directories in
`Sync` and writes it back in `Record`. The data format is the same everywhere.

## Operations

Every module describes these operations in its `STORE.md`:

| Operation | What it does |
| --- | --- |
| Setup | Prepares the store and records the whole current state as the starting point |
| Sync | Before the first change of a task: brings the working copy up to date and finds changes that were never recorded |
| Record | After a task: stores all changes of the task together, as one change |
| List | Lists the changes of one content, one file or the whole website, newest first |
| Read | Returns a file as it was at an earlier point, even if it has been removed since |
| Purge | Removes content from the history for good |

Comparing and restoring build on these and are the same for all modules. The `history` skill describes them.

## What a change contains

- the time in the format of the data format, with an offset
- the kind: `start`, `change`, `external` (found by `Sync`) or `restore`
- the reason in one sentence, in the user's language: what changed and why
- the person who asked for it, only if known. Never guess. See [editors.md](../skills/setup/references/editors.md)
- the ids of the pages, articles and blocks concerned
- the added, changed and removed files with their new content

## Rules for modules

- Record everything in `data/`, `design/` and `config/`. Leave out `node_modules/` at any level: a program can restore it. The output can be generated again, and reports are not
  part of the content. A module may record them too.
- Never lose anything silently. If `Sync` finds unrecorded changes, record them first, as a change of their
  own of the kind `external`. If the store and the working copy were both changed, stop, show
  the difference and ask.
- Never change recorded history, except with `Purge`. A restored state is a new change.
- `Purge` only after the user has confirmed exactly what is removed. Name copies that it does not reach.
- Never write the history to `www-public/`, and store no passwords or access data in the website.
- If an operation fails, say so in the report. Never claim that something was recorded when it was not.

To add a module, create its directory with a `STORE.md` that has the sections of [files](files/STORE.md), and
add it to the table above.
