# Routing module: firebase

Puts the rules into the configuration of Firebase Hosting. Works only with a backend module that uploads to Firebase Hosting, such as [gcp-simple-firebase](../../backend/gcp-simple-firebase/BACKEND.md).

**Tried out with a real website or a preview:** 301, 302, 307 and 308, redirects between domains, and 410 with Blaze. **Not tried yet:** `urlStyle` `file`. The open tests are in [TESTING.md](../../backend/gcp-simple-firebase/TESTING.md).

## Capabilities

| Kind | Possible | Instead |
| --- | --- | --- |
| `301`, `302` | yes | |
| `308` | partly | Becomes 301: the same for visitors and search engines. Only forms may lose what was entered |
| `307` | partly | Becomes 302: the same for visitors and search engines. Only forms may lose what was entered |
| `410` | yes, with `gone`, a setting that needs the plan Blaze | The address answers with 404. Search engines remove it as well, only more slowly |
| `main address` | yes, set up once with the domain | |
| `other domains` | yes, if every further domain has a site of its own | |

Tell the user during the setup that only 301 and 302 are possible, and what that means.

| Name | Value |
| --- | --- |
| `delivery` | `service` |
| `pages` | `no` |

## Setup

1. Give the overview from the table above, for the plan the user has chosen.
2. With Blaze, ask whether removed pages should answer with 410: "Search engines then forget them faster. It needs a small additional service in your project. With normal traffic it stays free of charge." If so, follow [GONE.md](GONE.md). It
   enters `gone` in `routingSettings` in `data/site.json`. With Spark, this is not possible, and nothing is entered.
3. `main address`: the backend module describes how the domain and the variant with or without `www.` are connected. HTTP leads to HTTPS on its own.

## Apply

The rules are uploaded together with the files, and take effect at the same moment.

1. **Create them** for every site in a temporary directory outside of the website: `redirects`, and with `gone` also `rewrites`. Firebase uses the first rule that fits, so the order is:
   1. every entry in `data/redirects.json` whose `from` belongs to the domain of the site, for exactly this address in the form `urlStyle` prescribes, and not for those below. With `directory`, also without the slash at the end and with `index.html`.
      Parameters such as `?a=1` are kept. 308 is written as 301, 307 as 302. The stored status stays
   2. with several domains, the redirects that lead from one domain to another, see [domains.md](../../skills/create-page/references/domains.md)

   An entry with 410 becomes a rewrite to the service. Without `gone`, it is left out, and Firebase answers with 404. Never use 404 for something else.

   A redirect wins over a file at the same address, but a file wins over the rewrite for 410. So a removed page must not be in the output any more.
2. **Show** what differs from the last upload as part of the plan of the backend module, and which rules take effect differently from how they are stored.
3. **Hand them over** to the backend module.

[scripts/rules.mjs](scripts/rules.mjs) creates them and is one possible way. It needs Node.js 18 or newer:

```sh
node scripts/rules.mjs <directory of the website> --out <file>
```

The file contains `redirects` and `rewrites` for every host, in the form of `firebase.json`.

## Verify

Request the addresses without following redirects:

- [ ] Every entry with `to` in `data/redirects.json` returns 301 or 302 and names the right address, which returns the status 200
- [ ] Every entry with 410 returns 410 with `gone`, otherwise 404. If it returns something else with `gone`, look at the service directly: if that answers with 410, Firebase does not pass the status on. Tell the user, and offer to remove the service
- [ ] `http://` and the other variant of `www.` lead to `baseUrl`
- [ ] With other domains, `/` and a deeper address of each one lead to the right place, over HTTPS without a warning

## Remove

The rules disappear with the next upload without them. If another backend module is used, they go with the old website. Offer to delete the service from [GONE.md](GONE.md), and wait until nothing refers to it any more.
