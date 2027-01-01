# Bring the website online

NoCMS generates the finished website in `www-public/`. How it gets to your web server is decided by the backend module. You choose it during the setup and can
change it at any time.

| Module | Choose it if |
| --- | --- |
| `manual` (default) | You want to copy the files yourself, or your hosting offers no SFTP |
| `sftp` | Your hosting offers SFTP and Claude should upload the website |
| `gcp-simple-firebase` | You have no hosting, or want one without a server to look after, and are fine with Google |

"Publish the article" does not put anything online. It only makes the article part of the generated website. An upload needs a request of its own, and Claude asks if you have not said it. An article can also go online at a set time, see [Publish later](publish-later.md).

**If several people or agents work on the website** in a shared Git repository, Claude looks there before every upload. If somebody has added something you do not have yet, nothing is uploaded until you have taken it over. Otherwise, their pages would disappear from the website.

## Copy the files yourself

Copy the **contents** of `www-public/`, not the directory itself, to the directory of your domain. If you are not sure what has changed, copy everything. Then say "Is the live
website working?" and Claude checks the addresses, HTTPS, the redirects and the error page.

If a language has a [domain of its own](languages.md#several-domains), its files are in `www-domains/`, for example in `www-domains/example.de/`. They belong to the directory of that domain.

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

### Redirects

What happens to old addresses when a page moves or is removed is a separate choice, see [Redirects and removed pages](redirects.md).

### If it does not work

| Problem | Often the reason |
| --- | --- |
| The login is refused | The hosting does not know your key yet, or the key is locked. Ask Claude to find the reason with you |
| The server is unknown or has changed | Its fingerprint has to be compared with the one your hosting names. If a known server suddenly has another one, ask your hosting before you accept it |
| Everything is uploaded, but the website looks as before | The directory does not belong to the domain, or a cache still delivers the old state |
| "sftp.json is missing" although you have uploaded before | You are working on another computer or have moved the directory. Claude then treats no file on the server as its own, and deletes nothing |

## Upload to Firebase Hosting

Firebase Hosting belongs to the Google Cloud. It delivers the website over HTTPS from servers around the world, and there is nothing to maintain. Your domain can stay with its present provider, you only change a few entries there.

> This module has been tried out with a real website and the plan Blaze. Removed pages and undoing an upload have only been tried in a preview, the plan Spark not at all. Look closely the first time.

You need a Google account. Say: "Put the website on Firebase." Claude guides you through the project, the login and the domain. You log in yourself, in the browser.

**You choose the plan.** Claude looks up the current prices for you.

| | Spark | Blaze |
| --- | --- | --- |
| Payment method | Not needed | Needed |
| Free of charge | Storage and transfer up to a limit, enough for most small websites | The same amount |
| Above the limit | The website is **switched off** until the limit starts anew | It stays online, and you pay for what exceeds the limit |
| Removed pages | Answer with "not found" (404) | Can answer with "gone for good" (410), through a small additional service |

With Blaze, a budget alert sends you an email. **It does not stop any costs.**

- **Upload:** Claude shows what is new, changed and removed, and asks. An upload always replaces the complete website. If you like, you get a preview at an address of its own first.
- **Undo:** Firebase keeps earlier releases. Say "Undo the last upload." As with SFTP, your content on the computer stays as it is.
- **Redirects:** only the kinds 301 and 302 are possible, see [Redirects and removed pages](redirects.md). For visitors, this makes hardly any difference.
- **Privacy:** Google sees the IP addresses of your visitors. This probably belongs into your privacy notice.

## Another way

For another service, say "Develop a backend module for WebDAV", for example. [DEVELOP.md](../agent/backend/DEVELOP.md) describes how this works.
