# Store module: git

Keeps the history in the Git repository that contains the website. A local repository is enough.

The website may be part of a larger repository. Everything here concerns only the directory of the website. Pass
its paths to every command, so that other work in the repository is left alone.

## Setup

- If the website is in a repository, use it. Otherwise ask whether to create one with `git init`.
- If name or email address are not configured, ask the user to set them. Do not invent them.
- Commit `data/`, `design/` and `config/`, as far as they are not committed yet, as `start`. Never commit `node_modules/`. If the render module creates one, it has to be ignored.
- If the repository has a remote, tell the user that everything pushed there, including unpublished content and all
  earlier states, can be read by everyone with access.

## Sync

1. Look at `git status` for the website. If a merge, rebase or similar is in progress, stop and tell the user.
2. Commit uncommitted changes in `data/`, `design/` and `config/` as `external`, before changing anything.
3. If the branch follows one of a remote, see "Shared repository".

### Shared repository

Others may work on the same website: a colleague, a second computer, or an agent that adds articles on its own. `git fetch` changes no file, so run it without asking. Then compare:

```sh
git rev-list --left-right --count HEAD...@{upstream}
git diff --stat HEAD...@{upstream} -- <website>
```

The first number counts commits that are only here, the second those that are only on the remote.

| Only here | Only on the remote | What to do |
| --- | --- | --- |
| any | 0 | Nothing is missing. Go on |
| 0 | 1 or more | Name what was added or changed, and ask whether to take it over: `git merge --ff-only @{upstream}` |
| 1 or more | 1 or more | Both sides have changed. Name both, and ask whether to join them: `git merge --no-edit @{upstream}` |

- If the user wants this to happen without a question from now on, note it in `config/rules.md`. Without that rule, ask every time.
- **Conflict:** run `git merge --abort`, so that nothing is left half done. Show the places with both versions, ask, and only then merge again with the decision of the user.
- A merge that touches files outside of the website concerns the rest of the repository as well. Say so before.
- After taking something over, generate the website again with the `render` skill and check it. Two articles created at the same time can have the same id: the one that is not public yet gets a new one.
- If the remote cannot be reached, say so and go on with the content. It then counts as not checked for "Current".

## Current

Before an upload: is anything missing here that others have added? Run `git fetch`, also if `Sync` has done so earlier in this task, and look at the second number above.

- No remote, or 0: yes, it is current.
- 1 or more: **no.** Take it over as under "Shared repository", generate and check again, and make a new plan. Changes on other branches, such as a draft that waits for its approval, do not count.
- If it cannot be checked, say so, and let the user decide.

## Record

One commit per task on the current branch, with exactly the files of this task:

```sh
git add -- <paths>
git commit -F <message file> -- <paths>
```

If `www-public/` or `www-domains/` is tracked by Git, include the files generated for this task, so that source and output fit
together in every commit. Otherwise leave it out. The commit time is the time of the change.

```text
Add opening hours for January

NoCMS-Kind: change
NoCMS-Content: 20261224-1, 20261225-1
```

The first line is the reason. If it is long, shorten it and continue after an empty line. The lines at the
end are trailers. Leave out `NoCMS-Content` if no page, article or block is concerned. The author comes from the
configuration of Git. If someone else asked for the change, add `NoCMS-By: <name>`.

- Never push unless the user asks for it.
- Never use `--amend`, `--no-verify`, `rebase`, `reset` or a forced push, and do not switch branches.
- If a hook rejects the commit, report its message and leave the changes in place.

## List

`git log` with the path. For a page or article, search for its id as well, because its file may have been renamed:

```sh
git log --date=iso-strict --grep="NoCMS-Content:.*\b20261224-1\b" -- <website>
git log --date=iso-strict --follow -- <file>
```

Combine both, because commits made without NoCMS have no trailers.

## Read

`git show <commit>:<path from the top level of the repository>`. For a removed file, take the parent of the commit
that removed it. Never use `git checkout` or `git restore` for this, because they overwrite the working copy.

## Purge

Removing content from Git rewrites the history of the whole repository and changes it for everyone who uses it. Explain
this and name what is not reached: remotes, clones, forks and backups. Do it only if the user confirms it
for exactly these files, with `git filter-repo` and after a backup of the repository. Leave the forced push that
is needed for a remote to the user. If access data was published, it must be changed in any case.

## Checks

- [ ] The website is in a repository, and `data/`, `design/` and `config/` are not ignored
- [ ] No `node_modules/` is tracked
- [ ] There are no uncommitted changes in them. Otherwise report a note
