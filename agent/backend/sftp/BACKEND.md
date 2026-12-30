# Backend module: sftp

Brings the website to a web server over SFTP. It works with every hosting that offers SFTP, no matter which one.

**Basic rule: without the explicit consent of the user, nothing on the server is overwritten and nothing is deleted.** Consent to overwriting is not consent to deleting,
each needs its own. No answer means no. This applies to every file, also to those this module uploaded itself, to the first upload, to undoing, and to
every tool.

This module describes what has to be achieved. It does not require a particular program: which one is used is decided on the computer of the user, see "Tools".

## Requirements

| Name | Value |
| --- | --- |
| `urlStyle` | `directory` if the server delivers `index.html` in directories, which almost all do. Otherwise `file` |
| `errorPage` | `errorPage` in `backendSettings`, such as `404.html`, if the user knows which file the hosting delivers for unknown addresses. Otherwise `none` |
| `images` | `output` |
| `serverFiles` | `yes` |
| `domains` | `yes`, if the hosting can give every domain a directory of its own |
| `schedule` | `user`, if the hosting can run a command of the user at a set time, such as a cron job. Otherwise `no` |

What the hosting must offer:

- access over SFTP, not only FTP. Being able to run commands on the server is not needed
- login without typing a password into the chat or a file, normally with an SSH key
- permission to read and write in the directory of the website
- HTTPS for the domain

If the hosting offers only FTP, this module does not fit. Say so instead of falling back to it.

## Setup

1. **Settings.** Ask for the values and enter them in `backendSettings` in `data/site.json`:

   | Name | Required | Meaning |
   | --- | --- | --- |
   | `host` | yes | Name of the server, such as `example.com`, or an alias from the SSH configuration of the user |
   | `path` | yes | Directory on the server that belongs to `baseUrl`, such as `/path/to/website`. Never the top level of the server |
   | `user` | no | `USER`. Not needed if the SSH configuration names it |
   | `port` | no | Not needed for 22 or if the SSH configuration names it |
   | `identityFile` | no | Path of the private key on the computer, such as `~/.ssh/example`. Only the path, never the key |
   | `storage` | yes | Directory on the computer for records and backups, see below. Relative to the website, or a full path such as `~/backups/example` |
   | `domains` | only with several | For every domain with pages of its own, see "Several domains" |

   If the website is in a repository others can read, recommend an alias in the SSH configuration. Then server, port and user name are not in the website.
2. **Place for records and backups.** Always ask the user where they should be, and explain what is stored there: the list of uploaded files and a copy of every file that is replaced or deleted on
   the server. Suggest `deploy/sftp` in the directory of the website, but never decide it yourself, and create nothing before the user has answered. Point out:

   - in a Git repository, such as that of the website: this module excludes the directory with a `.gitignore`. Without it, the backups, which can contain files with access data from the
     server, could be committed and pushed
   - in a directory that is synchronized with a cloud or served by a web server: the backups would get there as well
   - not in `www-public/`, because everything there is uploaded, nor in `data/`, `design/`, `config/`, `history/` or `reports/`. The directory must be empty or new, and only for this website

   If the user wants another place later, move the whole directory there and change the setting.
3. **Tool.** Choose one as described under "Tools".
4. **Login.** Find out what is already there: the system, the chosen tool, existing keys and agents (names only, never the content of a private key), and what the hosting offers for registering
   a key. Then explain only the steps that are still missing, for exactly this environment and in words the user understands. Look up how the hosting does it instead of guessing. There is no fixed way:
   if one does not work here, look for another that fulfills the rules.
   The user creates the key and registers it with the hosting. A key with a passphrase is good: the user unlocks it outside of the chat, for example in an SSH agent.
   Never ask for the passphrase. At the first connection, the user compares the fingerprint of the server with the one the hosting names, and accepts it
   themselves. Never switch off this check.
5. **Look around.** After the login, list the directory in `path`, without changing anything. Show the user what is there, and let them confirm that it is the right one. Guess
   neither the directory nor its structure: every hosting names it differently.

## Tools

Find out what is available on this computer, and suggest what fits best. Look for programs that are installed, such as a command line client of OpenSSH, WinSCP, lftp or rclone, and
for languages with a library for SFTP. Install nothing unasked. If nothing fits, name one or two options and let the user decide.

The tool, or a combination of tools, must be able to:

- log in with the key or agent of the user without asking, and refuse an unknown or changed server
- list a directory and tell files, directories and links apart
- download, upload, rename and delete **single, named** files, and create directories
- report every error, so that a missing file can be told apart from a failed request

Do not use functions that synchronize or mirror whole directories, unless they are limited to exactly the confirmed files. Many of them overwrite or delete on their own.
Agents and keys can be tied to a program, so test the login with the tool that is used later.

| Available | Possible way |
| --- | --- |
| OpenSSH and PowerShell | The script [scripts/sftp.ps1](scripts/sftp.ps1), which already follows all rules below, see "With the script" |
| Anything else | Carry out the steps under "Deploy" with it |

## Deploy

### Plan

Changes nothing on the server.

1. Read `sftp.json` in the directory of `storage`. If the setting is missing, ask for it first, see "Setup". If the file is missing or belongs to another `host` or `path`, no file on the server counts as one of this website.
2. Compare the content of every file in `www-public/` with the one on the server. Sizes and times are not reliable enough. If something cannot be read, stop. Never treat it as missing.
3. Sort every file into one group:

   | Group | When |
   | --- | --- |
   | New | It does not exist on the server |
   | Overwrite | It exists with another content. Say whether it is not from this website, or was changed on the server since the last upload |
   | Delete | It is in `sftp.json`, but no longer in `www-public/`. Say if it was changed on the server |
   | Unchanged | The content is the same |

   A file that is in `sftp.json` but no longer on the server was deleted there by someone else. The next upload takes it out of the list, unless it puts the file there again. Otherwise a file
   the user later creates under the same name would count as one of this website.

   Directories this module created and that become empty belong to "Delete" as well. Never suggest deleting anything else. Other files on the server are left alone.
4. Stop if a link is in the way, a file is where a directory is needed or the other way round, or `www-public/` has no `index.html`.
5. Show the target, the numbers and the names of the files. Name all files to overwrite and to delete. Long lists of new files can be summarized.

### Ask

Ask separately, as far as there is something in the group: upload the new files, overwrite these files, delete these files. The user can also exclude single files. Point out files
that are not from this website or were changed on the server, because their content would be lost there. If only a part is confirmed, say what this means, for example new
pages without the new start page.

### Upload

1. Compare again. If anything differs from the plan the user has confirmed, stop and show a new plan.
2. Download every file that is overwritten or deleted to `sftp-backup/<time>/` in the directory of `storage`. Without this copy, do not touch the file.
3. Create missing directories. Upload each file under a temporary name into its directory and then rename it, so that visitors never get half a file. Images and CSS come first, pages last.
   A new file must not replace one that has appeared in the meantime.
4. Delete the confirmed files last, one by one, and then the confirmed directories if they are really empty.
5. Stop at the first error. Then find out what is really on the server, and record that in `sftp.json`. If a temporary file is left over, name it and ask before deleting it.
6. Report what was done, what was not confirmed, and the name of the backup.

### What the module remembers

Everything is in the directory the user has chosen in `storage`. It contains a `.gitignore` with `*`, so that it does not get into a repository by accident. The files are the same with every tool, so the tool can be changed later. Hashes are SHA-256 of the content in
lower case, times look like `20261224T152600Z` (UTC).

- `sftp.json`: `host`, `path`, `files` (a list with `path` and `hash` of every file of this website that is on the server) and `directories` (those the module created). Files
  that were already on the server with the same content are included. `parts` names the files in which only a part belongs to this website. If the target changes, the old file is kept as `sftp-until-<time>.json`.
- `sftp-backup/<time>/backup.json`: `host`, `path` and `files`, a list of every changed file with `path`, `before` (hash or `null`), `after` (hash or `null`),
  `copy` (name of the copy next to it, `f` and six digits, or `null`) and `known` (hash in `sftp.json` before, or `null`).

Never delete backups unasked. If they need much space, name the oldest ones.

### With the script

[scripts/sftp.ps1](scripts/sftp.ps1) needs the program `sftp` of OpenSSH and PowerShell. It was tested with Windows PowerShell 5.1 on Windows. On other systems, PowerShell 7 would be needed, which is not tested.

```sh
powershell -NoProfile -ExecutionPolicy RemoteSigned -File scripts/sftp.ps1 -Action Plan -Site <directory of the website>
powershell -NoProfile -ExecutionPolicy RemoteSigned -File scripts/sftp.ps1 -Action Upload -Site <directory of the website> -PlanId <id>
```

- `Plan` shows the groups and an id. `Upload` works only with this id, and only as long as nothing has changed. Alone, it uploads only new files.
- Add `-Overwrite` only if the user has agreed to overwriting, and `-Delete` only if they have agreed to deleting.
- `-Skip <file>,<file>` leaves out single files.
- `-PartOf <file> -PartFrom <local file>` with both actions changes the part of a file on the server, such as `-PartOf .htaccess`. `-RemovePart` instead of `-PartFrom` removes it. Without `-PartOf`, the
  part on the server stays as it is.
- `-Undo <time>` with both actions uses the state before this upload instead of `www-public/`.
- `sshConfig` in `backendSettings` names another SSH configuration file than the default one, if needed.

It downloads the files of the website from the server for every comparison, which can take a while with many large images.

## Several domains

Every domain with `website` in `domains`, see [domains.md](../../skills/create-page/references/domains.md), is a target of its own, with a plan, separate consent, and records and backups in the directory `<host>/` within
`storage`. Its files come from `www-domains/<host>/`. The settings are in `domains` in `backendSettings`:

```json
"domains": { "example.de": { "path": "/path/to/german-website" } }
```

`path` is required and must differ from all others. `host`, `user`, `port` and `identityFile` are only needed if they differ. Let the user confirm each directory as in the setup. With the script, add `-Domain example.de` to every call.
Domains with `redirect` have no files. If a language moves to another domain, upload the new domain first and delete the old files last.

## Change a part of a file

A routing module such as [htaccess](../../routing/htaccess/ROUTING.md) can ask for a part of a file on the server to be changed. It says which file, and what the part contains. This module knows nothing about
the meaning, but the rules above apply in full:

- Only what is between the lines `# BEGIN NoCMS` and `# END NoCMS` changes. If the part does not exist yet, it is put at the beginning of the file. Everything else in the file stays byte by byte as it is.
  If a mark is missing or there several times, stop.
- If the file already exists, changing it is overwriting: show the new part, and ask. Before, a copy of the whole file goes into the backup.
- It belongs to the same plan as the other files, and is uploaded after the new pages and before anything is deleted.
- The file is not in the list of files of this website, even if the module created it, because the user may have added something. Therefore it is never suggested for deletion.
- If the part is to be removed, remove it with its marks and leave the rest, even if nothing is left.

## Schedule

Only for planned publications, see the [publish-later](../../skills/publish-later/SKILL.md) skill, and **not tried out yet** with a real hosting: say so, and suggest a harmless page for the first time.

**A task for Claude** uses the steps under "Deploy". The consent in advance counts as consent to overwriting for exactly the pages that change because of the publication, never for a file that is not from this website or was changed on the server, and never for deleting. The key has to be usable
without a passphrase being typed at that time.

**A job at the hosting** needs the user, because this module runs no commands on the server. Find out what the hosting offers, in which time zone, and what a job can run there. What has to be achieved:

- The new and changed files wait in a directory of their own, `nocms-scheduled/<time>/`, on the server but **not** reachable from the web. If there is no such place, this way is not possible. Nothing in `path` changes before the time.
- The job does the same as an upload: it checks that every file to be replaced still has the content it had when the state was prepared, and otherwise changes nothing. It keeps a copy of each, puts the files in place by renaming, pages last, and deletes nothing in `path`.
- It works once: when it is done or has stopped, a second run does nothing, also not a year later. It leaves a short record of what it did next to the files.
- It contains no access data. Show the user the complete job in plain words before they enter it, and test it before with a directory that is not public.

Afterwards, or to take it back: remove the job (the user does this), check the live files as under "Verify", and bring `sftp.json` up to date with what is really on the server. Ask before deleting the waiting directory.

## Verify

First make a new plan: everything that was confirmed must be unchanged now. Then, if the network is available:

- [ ] `baseUrl` is delivered over HTTPS, and `http://` redirects there. If not, tell the user
- [ ] The start page, one article, the CSS, one image, `robots.txt` and `sitemap.xml` are delivered with status 200 and match the local files. If not, `path` may be the wrong directory, or a cache delivers the old state
- [ ] New and changed pages are delivered, deleted ones return the status 404, unless there is a rule for the address
- [ ] An address that does not exist returns the status 404
- [ ] The checks of the routing module
- [ ] `data/`, `config/`, `history/` and `deploy/` are not accessible, nor is the directory in `storage` if it is somewhere else

If the website is broken, tell the user at once and suggest undoing. Do not undo without consent.

## Undo

There are two ways. Explain the difference:

- **The state on the server before an upload:** use its backup. Files that were overwritten or deleted come back, files that were new are deleted. Take the newest backup first. This is an upload like any
  other, with plan, separate consent and a backup of its own. The sources in `data/` do not change, so the next upload would bring the changes back.
- **An earlier state of the content:** restore it with the `history` skill, generate and deploy again.
