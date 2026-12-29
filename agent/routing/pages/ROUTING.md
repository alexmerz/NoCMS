# Routing module: pages

The website contains a small page at every old address that forwards to the new one. Works with every server and needs no access to its configuration.

## Capabilities

| Kind | Possible | Instead |
| --- | --- | --- |
| `301`, `308` | partly | Visitors get to the new address. The server answers with status 200 and a forwarding page. Search engines usually understand it, but less reliably |
| `302`, `307` | partly | The same. Search engines may take it for a permanent move |
| `410` | no | The page is missing in the output, so servers normally answer with 404. Search engines remove it as well, only more slowly |
| `main address` | no | The user sets it up with the hosting |
| `other domains` | no | The user sets up a redirect with the provider of the domain. As long as there is none, the domain does not lead to the website, and old addresses of a language that has moved to another domain lead to nothing |

| Name | Value |
| --- | --- |
| `delivery` | `none` |
| `pages` | `yes` |

## Setup

Nothing. If the server or the provider can do more, name the other modules, but do not insist.

## Apply

Nothing. The pages are part of the output.

## Verify

- [ ] Every entry with `to` in `data/redirects.json` leads to the right address, without a loop
- [ ] Every entry with status 410 returns the status 404 or 410, not an old page

## Remove

Nothing. The render module leaves out the pages if the new module states `pages: no`.
