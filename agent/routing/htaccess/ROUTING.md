# Routing module: htaccess

Writes the rules into the `.htaccess` of an Apache server. It works with every backend module that can bring this file to the server, and only changes its own part of it.

## Capabilities

| Kind | Possible | Instead |
| --- | --- | --- |
| `301`, `302`, `307`, `308` | yes | |
| `410` | yes | |
| `main address` | yes, with `mainAddress: true` | The user sets it up with the hosting |

This applies only if the server is an Apache, or compatible with it, reads `.htaccess`, and allows `mod_alias` and `mod_rewrite` there. Until the first check of the live website has shown that, say that it is
not certain yet.

| Name | Value |
| --- | --- |
| `delivery` | `file` |
| `pages` | `yes` |

## Setup

1. Find out whether the server reads `.htaccess`: ask the user, look at what the hosting says, and whether there already is such a file. If it does not, this module does not fit.
2. Look at `serverFiles` in the "Requirements" of the backend module:

   | `serverFiles` | Meaning for this module |
   | --- | --- |
   | `yes` | The backend module changes the part in the file on the server |
   | `user` | The user changes the file, and Claude explains how |
   | `no` or missing | This module does not fit, unless the user wants to change the file themselves |
3. Enter the settings in `routingSettings` in `data/site.json`:

   | Name | Required | Meaning |
   | --- | --- | --- |
   | `mainAddress` | no | `true`: `http://` and the variant with or without `www.` lead to `baseUrl`. `false`: the hosting takes care of it, or it is not wanted. Default: `true` |

   Before using `true`, check that `baseUrl` is delivered over HTTPS. Otherwise the website would no longer be accessible.

## Apply

The file is `.htaccess` at the top level of the directory that belongs to `baseUrl`. This module maintains only the part between the lines `# BEGIN NoCMS` and `# END NoCMS`, at the beginning of the file.
Everything else in the file stays byte by byte as it is.

1. **Create the part**, without the two marks, in a temporary directory outside of the website. It contains:
   - with `mainAddress: true` and a `baseUrl` with `https://` and without a port: a redirect with status 301 from `http://` and from the variant with or without `www.` to `baseUrl`. Only for these two host
     names, because other domains may use directories below. `/.well-known/` is left out, because certificates are often renewed through it
   - a rule for every entry in `data/redirects.json` with its status, for exactly this address in the form `urlStyle` prescribes, and not for those below. With `directory`, it also applies without the slash at
     the end and with `index.html`
   - conditions so that a missing Apache module does not make the website unavailable
2. **Show** the part, or what differs from the one on the server, and ask. If the file already exists, changing it is overwriting. If rules outside of the part concern the same addresses, name them.
3. **Hand it to the backend module** together with the upload: after the new pages, before old files are deleted.
4. **Verify at once.** Mistakes in this file can make the whole website unavailable.

[scripts/htaccess.ps1](scripts/htaccess.ps1) creates the part and is one possible way. It needs PowerShell, and was tested with Windows PowerShell 5.1.

```sh
powershell -NoProfile -ExecutionPolicy RemoteSigned -File scripts/htaccess.ps1 -Site <directory of the website> -Out <file>
```

## Verify

Request the addresses without following redirects:

- [ ] The start page returns the status 200. If the server answers with 500, tell the user at once and suggest undoing
- [ ] Every entry in `data/redirects.json` returns its status, and redirects name the right address, which returns the status 200
- [ ] With `mainAddress: true`, `http://` and the other variant of `www.` lead to `baseUrl` with status 301, without a loop

If a rule returns 200 with a forwarding page, the server does not read the file or does not allow the Apache module.

## Remove

Remove the part including its two marks in the same way, with the consent of the user. The rest of the file stays, and so does the file, even if it is empty.
