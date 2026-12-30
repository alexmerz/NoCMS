# Backend module: manual

The user copies the website to the web server. Any server that delivers files will do.

## Requirements

| Name | Value |
| --- | --- |
| `urlStyle` | `directory` if the server delivers `index.html` in directories, which almost all do. Otherwise `file` |
| `errorPage` | `errorPage` in `backendSettings`, such as `404.html`, if the user knows which file the hosting delivers for unknown addresses. Otherwise `none` |
| `images` | `output` |
| `serverFiles` | `user` |
| `domains` | `user` |
| `schedule` | `no` |

## Setup

Nothing. Tell the user that the contents of `www-public/`, not the directory itself, belong at the address in `baseUrl`, and that the server
should use HTTPS. With several domains, the contents of `www-domains/<host>/` belong to the directory of this domain. If the hosting cannot give it a directory of its own, `website` does not work there.

## Deploy

This module uploads nothing. Name the files that changed in `www-public/` since the last time, if that is known, and files to delete on the server.
Recommend copying the whole contents if in doubt.

If the routing module wants a part of a file on the server to be changed, give the user this part including the lines `# BEGIN NoCMS` and `# END NoCMS`, and explain where it belongs: at the beginning of the
file, or in place of the part that is already there. Everything else in the file has to stay. Recommend keeping a copy of the file. New pages come first, then this file, and old files are deleted last.

For a planned publication, Claude can generate the files at that time and name them, but the user has to copy them. Say this when it is planned.

## Verify

After the user has copied the files, and only if the network is available:

- [ ] `baseUrl` is delivered over HTTPS, and `http://` redirects there
- [ ] The start page, one article, the CSS, one image, `robots.txt` and `sitemap.xml` are delivered with status 200 and match the local files
- [ ] An address that does not exist returns the status 404
- [ ] The checks of the routing module
- [ ] `data/`, `config/` and `history/` are not accessible

## Undo

Restore the earlier state with the `history` skill, generate and copy again.
