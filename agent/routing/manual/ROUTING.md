# Routing module: manual

The user enters the rules where their server or provider expects them, for example in the configuration of the server or on a page of the provider. Claude prepares them and explains the steps.

## Capabilities

They depend on the server. Find out during the setup what it offers, and fill in this table for the overview:

| Kind | Possible | Instead |
| --- | --- | --- |
| `301`, `308` | `yes` if the user can enter redirects | The forwarding page, as with the module [pages](../pages/ROUTING.md) |
| `302`, `307` | `yes` if temporary redirects can be entered | The same |
| `410` | `yes` if a status can be entered | Normally 404 |
| `main address` | `yes` if the hosting offers it | Nothing |
| `other domains` | `yes` if the hosting or the provider of the domain offers redirects for a whole domain | Nothing. If only a single target is possible, it is the one of `/`, and deeper addresses are lost |

As long as a rule is not entered, the column "Instead" applies.

| Name | Value |
| --- | --- |
| `delivery` | `user` |
| `pages` | `yes`. `no` if the server prefers files to rules, see `pages` in the settings |

## Setup

Ask which server or provider it is, and look up what it can do instead of guessing. Enter the result in `routingSettings` in `data/site.json`:

| Name | Required | Meaning |
| --- | --- | --- |
| `statuses` | yes | List of the statuses the user can enter, e.g. `[301, 302]`. An empty list if none |
| `mainAddress` | yes | `true` if the hosting takes care of `http://` and `www.`, otherwise `false` |
| `otherDomains` | no | `true` if redirects for a whole domain are possible. Only needed with other domains |
| `pages` | no | `false` if forwarding pages would hide the rules. Default: `true` |

## Apply

1. Name the rules that were added, changed or removed since the last time, if that is known. Otherwise name all of them. Leave out those the server cannot implement, and say so.
2. Show each rule with the full old and new address and the status, in the form the server or provider expects, ready to be copied. Explain where to enter them, for the real environment of the user.
3. The new pages have to be online before the rules are entered, and the rules before old files are deleted.
4. With other domains, the same applies to the addresses that lead from one domain to another, see [domains.md](../../skills/create-page/references/domains.md).
5. Say that these rules have to be removed there as well when an address is used again.

## Verify

After the user has entered the rules, request the old addresses without following redirects:

- [ ] Every rule the server can implement returns its status, and redirects name the right address
- [ ] The new addresses return the status 200, without a loop
- [ ] With `mainAddress: true`, `http://` and the other variant of `www.` lead to `baseUrl`
- [ ] With other domains, `/` and a deeper address of each one lead to the right place, over HTTPS without a warning

## Remove

Name the rules the user can delete there. Rules that are still needed should stay until the new module works.
