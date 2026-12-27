# Bring the website online

NoCMS generates the finished website in `www-public/`. How it gets to your web server is decided by the backend module. You choose it during the setup and can
change it at any time.

| Module | Choose it if |
| --- | --- |
| `manual` (default) | You want to copy the files yourself, or your hosting offers no SFTP |
| `sftp` | Your hosting offers SFTP and Claude should upload the website |

"Publish the article" does not put anything online. It only makes the article part of the generated website. An upload needs a request of its own, and Claude asks if you have not said it.

## Copy the files yourself

Copy the **contents** of `www-public/`, not the directory itself, to the directory of your domain. If you are not sure what has changed, copy everything. Then say "Is the live
website working?" and Claude checks the addresses, HTTPS, the redirects and the error page.

## Upload with SFTP

### What you need

- A hosting with SFTP. FTP alone is not enough, because it is a different, usually unencrypted, protocol.
- The access data your hosting has given you, and the directory of your domain.
- A login that works without typing a password into the chat, normally with an SSH key. Claude never asks for passwords, and you should never write one there.

You do not have to know how this works, or which program to use. Say "Help me prepare the login for SFTP." Claude looks at your computer, asks about your hosting, and explains the steps that fit both. You
take the steps that involve secrets yourself, outside of the chat, and you confirm that it is the right server.

### Set it up

Say: "Upload the website with SFTP from now on." Claude asks for the server and the directory, shows you what is there, and asks where records and backups should be kept.

**Records and backups** are a list of the uploaded files and a copy of every file that is replaced or deleted on the server. The suggestion is `deploy/sftp` in the directory of the website. They can
contain files with access data from the server. Therefore choose no directory that is synchronized with others or is itself online. In a Git repository, NoCMS excludes the directory.

### Upload

Say: "Bring the website online." Claude first shows a plan and changes nothing yet:

| Group | Meaning |
| --- | --- |
| New | The file does not exist on the server |
| Overwrite | It exists with other content. Claude says so if it is not from this website or was changed on the server |
| Delete | It was uploaded earlier and no longer belongs to the website. Files that are not from NoCMS are never suggested |

You agree to uploading, overwriting and deleting **separately**, and can exclude single files. No answer means no. If something changes on the server after the plan, the upload stops and
you get a new plan. Afterwards, Claude checks the live website.

### Undo

Claude explains the difference between two ways:

- **"Undo the last upload"** restores the files on the server from the backup. Your content on the computer stays as it is, so the next upload would bring the changes back.
- **"Restore the article as it was yesterday"** changes the content. Then it has to be uploaded again.

### Redirects on Apache servers

If your hosting uses Apache, as most shared hostings do, Claude can maintain a part of the `.htaccess`: a redirect to HTTPS and to the address with or without `www.`, and redirects for
pages whose address has changed. This is off by default. Say: "Maintain the redirects on the server." Everything else in the file stays as it is.

### If it does not work

| Problem | Often the reason |
| --- | --- |
| The login is refused | The hosting does not know your key yet, or the key is locked. Ask Claude to find the reason with you |
| The server is unknown or has changed | Its fingerprint has to be compared with the one your hosting names. If a known server suddenly has another one, ask your hosting before you accept it |
| Everything is uploaded, but the website looks as before | The directory does not belong to the domain, or a cache still delivers the old state |
| "sftp.json is missing" although you have uploaded before | You are working on another computer or have moved the directory. Claude then treats no file on the server as its own, and deletes nothing |

## Another way

For another service, say "Develop a backend module for WebDAV", for example. [DEVELOP.md](../agent/backend/DEVELOP.md) describes how this works.
