# Routing modules

A routing module describes how the rules for old addresses take effect: redirects, and addresses with a status such as 410. It knows nothing about the content. How the files of the website get
online is the job of the [backend modules](../backend/README.md). Both are chosen separately, because the same server can offer several ways, for example a file it reads or a service of the provider.

The rules themselves are in `data/redirects.json`, described in [addresses.md](../skills/create-page/references/addresses.md). They say what visitors should get, not how. **They are always
stored, no matter whether the module can implement them.** After a change of the module, they can take effect.

A website selects its module with `routing` in `data/site.json`. The value is the name of a module.

## Where modules are

Look for the module `<name>` in this order, and use the first one:

1. `config/routing/<name>/` in the website: its own module
2. `<name>/` in this directory: a module of the plugin

If neither exists, say so and ask. Otherwise the same applies as for [backend modules](../backend/README.md) of a website.

| Module | Meaning |
| --- | --- |
| [pages](pages/ROUTING.md) | Default. Only pages in the output that forward to the new address |
| [htaccess](htaccess/ROUTING.md) | Rules in the `.htaccess` of an Apache server, with any backend module that can bring the file there |
| [firebase](firebase/ROUTING.md) | Rules in the configuration of Firebase Hosting, together with a backend module that uploads there |
| [manual](manual/ROUTING.md) | The user enters the rules at the server or the provider |

**If `routing` is missing,** the website is from a version before 0.4.0. Then this applies until the `setup` skill has brought it up to date:

| Situation | Applies |
| --- | --- |
| The backend module states `redirects` with the value `server` | The backend module implements the rules itself, as it describes. The render module creates no forwarding pages |
| `backendSettings` contains `htaccess: true` | `htaccess` |
| Otherwise | `pages` |

## Sections of a `ROUTING.md`

| Section | Content |
| --- | --- |
| Capabilities | What the module can implement, see below |
| Setup | What has to be configured or found out once, and by whom |
| Apply | How the rules get to the server or service, and how it is found out beforehand what will change |
| Verify | Checks of the live website |
| Remove | How the rules of this website disappear again, for example before another module is used |

## Capabilities

No module has to be able to do everything. What it cannot do is a normal case, not an error, and it says so openly.

Every module states for each kind of rule `yes`, `partly` or `no`, and for `partly` and `no` what visitors and search engines get instead:

| Kind | Meaning |
| --- | --- |
| `301`, `308` | The address has moved for good |
| `302`, `307` | The address leads somewhere else for a while |
| `410` | The content was removed on purpose and has no replacement |
| `main address` | `http://` and the variant with or without `www.` lead to `baseUrl`. This follows from `baseUrl` and is not in `data/redirects.json` |
| `other domains` | Addresses requested at a domain they do not belong to lead to the right one. Only matters if `data/site.json` has `domains`, see [domains.md](../skills/create-page/references/domains.md). Missing counts as `no` |

If this depends on the server or the plan of the user, the module says how to find out during the setup. If it depends on a setting, the cell begins with ``yes, with `name` ``, where `name` is
in `routingSettings`. Without it, the kind counts as `no`, unless the module names
another default.

It also states:

| Name | Values |
| --- | --- |
| `delivery` | `none`: nothing to do besides the output. `file`: the backend module puts a file, or a part of one, on the server. `service`: the module enters the rules itself, for example through an API. `user`: the user does it |
| `pages` | `yes`: the render module also creates forwarding pages for all redirects, so that they work even if the rules do not. `no`: it does not, for example because the server prefers files to rules |

If a language was renamed, there is a rule for each of its addresses, all with the same change at the beginning, such as `de/…` to `de-de/…`. A module may put them together into one rule, if no other rule gets a different result by it.

## Existing rules

If a website is already online, its server can contain rules worth keeping. These modules can read them, also if another one is used later: [htaccess](htaccess/ROUTING.md) for Apache servers.

## Tell the user what works

The user always has to be able to know which rules take effect. `routingNotices` in `data/site.json` decides how often Claude says so unasked:

| Value | Meaning |
| --- | --- |
| `always` | Default, also if the field is missing: the overview, and in addition a notice for every change whose rule takes effect only partly or not at all. Not only for articles, but also for pages, categories, tags and authors |
| `once` | Only the overview |

- **Overview:** which kinds of rules work with this configuration, which do not, and what happens instead. Give it during the setup, and again with both values whenever the backend module, the routing
  module or their settings change.
- **Notice:** one sentence in the report, with the consequence. For example: "The page is removed and noted as gone for good (410). Your server currently answers with 404 instead, which search engines
  understand as well, only more slowly." Several rules of the same kind are one notice.
- Speak of what visitors and search engines notice. Status codes can be in brackets.
- That a rule was stored is always in the report. If the user asks, answer completely with both values. If a check of the live website shows that a rule does not work although it should, that is an
  error, and is always reported.

## Rules for modules

The rules for [backend modules](../backend/README.md) apply here as well: describe what has to be achieved and not one particular tool, write nothing to `data/`, `design/` or `config/`, ask for the place of records,
and store no secrets. In addition:

- Settings that are not secret are in `routingSettings` in `data/site.json`. The module describes them.
- Rules at the server or provider that are not from this website stay as they are. If they contradict a rule of this website, name both and ask.
- Before changing anything online, show which rules are added, changed and removed, and ask. Consent to an upload is only consent to the rules if they were part of what was shown.
- Never leave out a rule silently. If one cannot be implemented, implement the others and name it.
- Rules apply to exactly the stored address, not to those below it.
- With `delivery: file`, the module does not transfer the file itself. It hands it to the backend module, whose rules for overwriting, consent and backups apply.

## A module of your own

A new module is developed in `config/routing/<name>/` of the website, for example for the API of a provider, without changing the plugin. Follow [DEVELOP.md](../backend/DEVELOP.md) with these
differences: the file is called `ROUTING.md` and has the sections above, the settings are in `routingSettings`, and a proven module gets to `agent/routing/<name>/`. Name it after the
technology or the service, not after the backend module: several backend modules can use it. Try it out with an address nobody uses.
