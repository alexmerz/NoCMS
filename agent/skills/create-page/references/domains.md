# Several domains

Only needed if `data/site.json` contains `domains`, or if the user has or wants more than one domain for the website. `baseUrl` stays the main domain. The variant with or without `www.` and `http://` are not domains of
their own.

## What another domain can do

| `use` | Visitors of the domain | Suggest it if |
| --- | --- | --- |
| `redirect` | get to the website at its main address, for example from `example.de` to `https://example.com/de/` | in most cases. Everything stays at one address, which search engines prefer. Needs a redirect for the whole domain |
| `website` | see one or more languages at this domain, for example the German pages at `https://example.de/de/…` | the domains stand for markets or brands of their own. Needs a hosting that delivers different files for each domain |

Explain the difference with these consequences before the user decides. Two more facts that matter for `website`:

- Search engines treat a country domain such as `.de` as made for this country. For readers of the same language elsewhere, that can be a disadvantage.
- The domains are separate websites for search engines. Links and reputation count for each one.

Showing the same pages at two domains is not an option to offer. If the server does it anyway, for example until a redirect is set up, the canonical URL says which address counts.

## `domains` in `data/site.json`

```json
"domains": [
  { "url": "https://example.de", "use": "redirect", "to": "de" },
  { "url": "https://example.fr", "use": "website", "languages": ["fr"] }
]
```

| Field | Meaning |
| --- | --- |
| `url` | Address without a path and without a trailing slash. With or without `www.`, as visitors should see it |
| `use` | `redirect` or `website` |
| `to` | Only for `redirect`: logical address `/` of this domain leads to. Default: the start page of the primary language |
| `languages` | Only for `website`: the languages at this domain. The first one is its primary language, whose start page is at `/` |

- Country versions count as languages here, for example `example.at` with `["de-at"]`, see [country-versions.md](country-versions.md).
- A language is at exactly one domain. All languages that no entry names are at `baseUrl`, always including `defaultLanguage`.
- Every domain is in the list once, `baseUrl` never.
- **Always store what the user wants,** no matter whether the backend and the routing module can implement it. Say what does not take effect, see "What takes effect".

## Which address counts

Every page has exactly one URL: the domain of its language, followed by the same path as with a single domain. The language stays in the path, so that it can move to another domain later without new paths. This URL is
used everywhere: `canonical`, `og:url`, `hreflang`, structured data, breadcrumbs, sitemap and feeds. Domains with `redirect` never appear in the output.

- "The top level" in [addresses.md](addresses.md) and `rootPage` apply to each domain with its own primary language. At `https://example.fr/` is the French start page, with this address as its canonical URL.
- `hreflang` connects the variants across the domains. `x-default` stays the variant in `defaultLanguage`.
- A `canonical` in a page still takes precedence.

An address requested at a domain it does not belong to **leads to its URL**, with the status 301:

| Requested | Leads to |
| --- | --- |
| `/` of a domain with `redirect` | the URL of `to` |
| `/<language>/…`, but the language is at another domain | the same path at the domain of the language |
| anything else at a domain with `redirect` | the same path at `baseUrl` |

This follows from `domains` and is not in `data/redirects.json`. The rules there apply at the domain of the language in `from`, and `to` can be at another one.

## Output

The render module writes one directory per domain, each complete on its own and as described for a single domain:

| Domain | Directory |
| --- | --- |
| `baseUrl` | `www-public/` |
| Other domains with `website` | `www-domains/<host>/`, such as `www-domains/example.fr/` |
| Domains with `redirect` | none |

- Each directory contains only the pages, overview pages, author pages, feeds and forwarding pages of its languages, the images they use, the CSS, its own `sitemap.xml` and `robots.txt`, and the error page in its primary language.
- Links to a page at the same domain are relative, to a page at another one the full URL. That concerns above all the language selection. The domains in `domains` do not count as other websites: links to them open in the same tab.
- The language selection lists all languages of the website on every domain.
- If a domain is removed or changes its `use`, its directory in `www-domains/` is removed after confirmation.

What the skills and modules say about `www-public/` applies to each of these directories: never edit them by hand, and upload only their contents, each to its own domain.

## What takes effect

| `use` | Decided by |
| --- | --- |
| `redirect`, and languages that have moved to another domain | `other domains` in the "Capabilities" of the routing module |
| `website` | `domains` in the "Requirements" of the backend module |

If the value is missing there, it counts as `no`. Then name other ways: many providers of domains offer a redirect to a full address as a setting. For the user, it is done if the domain leads to the right page. Each domain needs a
certificate for HTTPS, also one that only redirects, otherwise browsers show a warning instead.

## Change domains

1. Explain what changes: with `website`, all addresses of the languages concerned. If they were already online, say that search engines need weeks to notice, and that the old addresses must redirect for a long time. Check
   "What takes effect" first: without a way to redirect, old links would lead to nothing. Ask for confirmation.
2. Look for the old addresses as described under "Domain" in the `setup` skill, and change `domains`.
3. Do the setup of the backend and routing module for the domain, as far as they have one.
4. Generate the whole website with the `render` skill.
5. When it goes online: first the new domain, then the redirects, and last the deletion of the old files.
