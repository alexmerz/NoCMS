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
- Host name, user name and the directory of your domain. The hosting names them, often under "SSH" or "SFTP".
- An SSH key. Claude never asks for passwords, and you should never write one into the chat.
- A program for SFTP. Windows 10 and 11, macOS and most Linux systems already have OpenSSH. Claude looks for what is available and suggests something suitable.

### Prepare the login

You do this once, in a terminal and not in the chat:

1. Create a key, if you have none yet:

   ```sh
   ssh-keygen -t ed25519
   ```

2. Register the **public** key, the file ending in `.pub`, with your hosting. The other file stays on your computer.
3. If the key has a passphrase, add it to the SSH agent, so that Claude can use it without knowing the passphrase:

   ```sh
   ssh-add
   ```

   On Windows, the service "OpenSSH Authentication Agent" has to be running for this. It is switched off by default.
4. Log in once. Compare the fingerprint that is shown with the one your hosting names, and accept it only if they are the same:

   ```sh
   sftp USER@example.com
   ```

If your website is in a repository that others can read, use an alias, so that server and user name stay out of it. Add it to the file `.ssh/config` in your user directory:

```text
Host my-website
  HostName example.com
  User USER
```

Then `my-website` is the name of the server for Claude, and `sftp my-website` has to work in the terminal.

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
| The login is refused | The public key is not registered, or the key with a passphrase is not in the agent. Try `sftp` in the terminal first |
| The server is unknown or has changed | Log in once in the terminal and compare the fingerprint. If a known server suddenly has another one, ask your hosting first |
| Everything is uploaded, but the website looks as before | The directory does not belong to the domain, or a cache still delivers the old state |
| "sftp.json is missing" although you have uploaded before | You are working on another computer or have moved the directory. Claude then treats no file on the server as its own, and deletes nothing |

## Another way

For another service, say "Develop a backend module for WebDAV", for example. [DEVELOP.md](../agent/backend/DEVELOP.md) describes how this works.
