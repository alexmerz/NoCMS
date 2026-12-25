# Backend module: manual

The user copies the website to the web server. Any server that delivers files will do.

## Requirements

| Name | Value |
| --- | --- |
| `redirects` | `output` |
| `urlStyle` | `directory` if the server delivers `index.html` in directories, which almost all do. Otherwise `file` |
| `errorPage` | `none` |
| `images` | `output` |

## Setup

Nothing. Tell the user that the contents of `www-public/`, not the directory itself, belong at the address in `baseUrl`, and that the server
should use HTTPS.

## Deploy

This module uploads nothing. Name the files that changed in `www-public/` since the last time, if that is known, and files to delete on the server.
Recommend copying the whole contents if in doubt.

If the server supports redirects with the status 301, recommend setting them up for the entries in `data/redirects.json`, because search engines
interpret them most reliably. Offer to write the rules for the server, for example for Apache or nginx. The generated redirect pages work without them.

## Verify

After the user has copied the files, and only if the network is available:

- [ ] `baseUrl` is delivered over HTTPS, and `http://` redirects there
- [ ] The start page, one article, the CSS, one image, `robots.txt` and `sitemap.xml` are delivered with status 200 and match the local files
- [ ] An address that does not exist returns the status 404
- [ ] Entries in `data/redirects.json` lead to the right address
- [ ] `data/`, `config/` and `history/` are not accessible

## Undo

Restore the earlier state with the `history` skill, generate and copy again.
