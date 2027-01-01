# Store module: files

Keeps the history as ordinary files in `history/`, next to `data/`. It needs no other program and can be read
without NoCMS.

## Format

Every change is a directory. Its name is the time in UTC, so the names sort by time:

```text
history/
  20261224T142600Z/
    change.json
    files/
      data/site.json
      data/pages/en/index.md
      …
```

If the name exists already, append `-2`, `-3` …

`change.json`:

```json
{
  "time": "2026-12-24T15:26:00+01:00",
  "kind": "change",
  "reason": "Opening hours for January added",
  "by": "Maria Example",
  "content": ["20261224-1"],
  "files": {
    "data/pages/en/opening-hours.md": "changed",
    "data/media/door.jpg": "added",
    "data/media/old-door.jpg": "removed"
  }
}
```

- `by` is optional. `content` is empty if no page, article or block is concerned.
- Paths are relative to the directory of the website, with `/`. A renamed file is one removed and one added file.
- `files/` contains every added or changed file completely, in its new state. Removed files are only
  in the list, because their last state is in an earlier change.

The **recorded state** of a file is its copy in the newest change that lists it. If that change says `removed`,
there is none.

## Setup

Create `history/` and a first change of the kind `start` with all files from `data/`, `design/` and `config/` without `node_modules/`, all
`added`. If the website already has a `history/`, continue it and do not start again.

If `history/` would be delivered by the web server because the whole directory of the website is public, tell the user.
Only `www-public/` and `www-domains/` should be.

## Sync

Compare the files in `data/`, `design/` and `config/`, without `node_modules/`, with their recorded state, byte by byte, with a short script.
If no script can run, compare at least all files the task will change. Record differences as `external`, before
changing anything.

If `history/` does not exist, do the setup first.

## Current

Always yes: there is only this copy. If the user says that they work on the website at a second place, recommend the module `git`.

## Record

1. Create the directory of the change and copy the files into `files/`. Copy them, do not write them again from
   memory. If a binary file such as an image cannot be copied, list it under `notStored` in `change.json`
   and name it in the report.
2. Write `change.json` last. A directory without it is an interrupted attempt and does not count. Do not
   delete it, name it.

## List

Read the `change.json` files, newest first. For a page or article, look for its id in `content`. For other files, look for
the path in `files`.

## Read

For the state at a certain time, take the newest change up to then that lists the file. If it says `removed`, the
file did not exist at that time.

## Purge

Delete the copies in question from `files/` in all changes, and set their entry in `change.json` to `purged`. Also
check `reason` for the information to be removed. Backups and other copies of the website are not reached.

## Checks

- [ ] `store-changes`: Every change has a valid `change.json` with a known `kind`, and its name fits `time`
- [ ] `store-files`: Every `added` or `changed` file is in `files/`, unless it is in `notStored`, and there are no others
- [ ] `store-state`: The working copy matches the recorded state. Differences are a note: they are recorded with the next change
- [ ] `store-public`: `www-public/` and `www-domains/` contain no `history/`
