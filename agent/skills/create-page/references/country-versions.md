# Country versions of a language

A language can differ from country to country: German in Germany, Austria and Switzerland, or Spanish in Spain, Mexico and Argentina. It is not only about words, but also about prices, laws, addresses and contacts. This is only needed if
the website has more than one version of the same language, or should get one.

A country version is an entry of its own in `languages` of `data/site.json`, such as `de-at`: the language, a hyphen and the country in lower case (ISO 3166-1, for the United Kingdom `gb`). It has its own directory in `data/pages/`, its own
addresses `/de-at/…` and its own entry in the language selection.

## The default version

One version of each language is the default version. The others name it in `fallback` and show its content wherever they have nothing of their own:

```json
"languages": {
  "de-de": { "label": "Deutsch (Deutschland)", "description": "…", "navigation": [], "tagPath": "schlagwoerter", "authorPath": "autoren", "strings": {} },
  "de-at": { "label": "Deutsch (Österreich)", "fallback": "de-de" },
  "de-ch": { "label": "Deutsch (Schweiz)", "fallback": "de-de", "strings": { "home": "Startseite" } }
}
```

- **The user decides which version is the default,** never Claude. Suggest the one with the most readers or the most complete texts.
- The default version can also be the language without a country, such as `de` or `es`. Its texts are then meant for all countries without a version of their own.
- `fallback` names a version of the same language that has no `fallback` itself. The version in `defaultLanguage` cannot have one. Only `label` is required besides it.
- Versions of one language without a default version are possible on older websites. Then each stands alone, and what is missing is missing. Ask which one is the default.

## What a country version shows

| Part | Without something of its own |
| --- | --- |
| Pages and articles | The published page of the default version, at the same path below `/de-at/`. An unpublished page of its own changes nothing yet |
| Blocks | The block of the default version, also in pages of its own |
| `navigation`, `tagPath`, `authorPath`, `archivePath`, `aboutPage`, `embedOverviewPage`, `description`, and each text in `strings` | The value of the default version |
| Texts per language, such as labels and slugs of categories and tags, texts of authors, images and fields | The text of the default version. Only add a text for the country where it differs |

- Links in shown texts stay in the country version, as long as it has the page.
- **A page that is not meant for a country,** such as a delivery offer or a legal notice, gets `notShownIn` in the default version, a list such as `[de-ch]`. Ask about this for legal pages, prices, contacts and offers when a country is
  added. Then remove its entry from the `navigation` of the country, and look for links to it.
- Never write a copy of a text into the country version only to have a file there.

## Which address counts

Search engines should not find the same text several times. Therefore:

| Page of the country version | `canonical` | Sitemap and `hreflang` |
| --- | --- | --- |
| Has a text of its own | Its own URL | Yes |
| Shows the default version | The URL there, or the `canonical` of the page there | No |
| Overview, archive or author page listing only shown articles | The URL of this page in the default version | No |

Tell the user the consequence: as long as a country shows only the texts of the default version, visitors can use its pages, but search engines list those of the default version. Whoever wants to be found in a country needs texts for it, at
least for the most important pages.

- `hreflang` is the key of the version, such as `de-at`. If there is no entry for the language alone, the default version is also given as `de`, for readers from all other countries. `x-default` stays the variant in `defaultLanguage`.
- Search engines only know codes of countries. `es-419` for Latin America is possible as a key, but they ignore it. Suggest countries, or `es` as the default version.
- **Never redirect visitors by their location or the language of their browser.** Search engines may then miss versions, and visitors cannot reach the one they want. The language selection is enough.

Each country can be at a domain of its own, such as `example.at` for `de-at`, see [domains.md](domains.md). It should have at least a start page of its own then.

## A text for a country

1. Create the file in the directory of the version, with its own `id`, the same file name and, for articles, the same `slug`, so that the address stays the same. It replaces the shown page once it is published.
2. Connect both with `variantGroup` and `synchronized`, as described in [variants.md](variants.md). With `true`, both say the same, only in the words of the country. With `false`, the content can differ, for example because of the law.
3. Adapt what differs in the country: words, spelling, forms of address, currency, units, laws, contacts. Rules of the website for this are in `config/editorial/`. Ask for facts such as prices, never convert or guess them.

If only a small part differs, such as a price or an address, a [block](../../blocks/SKILL.md) with a version for the country is enough. The page then still counts as shown from the default version.

If the text for a country is removed or unpublished, the page of the default version is back at its place. If the address changes because of that, it needs a rule.

## Add or change

Read this for the first country version, for a further one, and when a website gets an update that asks for it. Explain the choice in plain words, with the addresses before and after:

| Way | Addresses | Suggest it if |
| --- | --- | --- |
| **Stay with languages** | All stay | One text per language is enough for all countries. Nothing changes, and it can be decided anew at any time |
| **Add countries, the language stays** (`de` + `de-at`) | All stay, the ones of the countries are new | The website is online already. `/de/` is the default version |
| **Rename the language to a country** (`de` → `de-de`, + `de-at`) | Every address of the language changes, `/de/…` becomes `/de-de/…` | The website is not online yet, or the user wants the country in every address and accepts the redirects |

**Add a country:** add the entry with `label` and `fallback`, ask about pages not meant for the country, and offer texts of its own for the most important pages. Do not translate or adapt anything unasked. Generate the whole website and
check it. A key once chosen is hard to change, because it is part of every address.

**Rename a language:** the user has to agree after hearing that every address of the language changes, that the old ones have to redirect for a long time, that search engines need weeks to follow, and what the routing module can do.

1. List the published addresses of the language with `node "${CLAUDE_PLUGIN_ROOT}/skills/check-page/scripts/check.mjs" <directory of the website> --addresses`, or put the list together without the program.
2. Rename the directories in `data/pages/`, `data/planned/` and `data/blocks/`, and the key everywhere it is used: `languages`, `defaultLanguage` and `domains` in `data/site.json`, texts per language in `data/` and `config/`, `language` in `config/layouts.json`, links between
   languages in the texts. Rules in `config/editorial/<language>/` stay where they are if they apply to all countries.
3. In `data/redirects.json`, bring `to` of the present rules up to date, and add a rule from every listed address to the new one, including the start page. If the website was never online, leave these rules out.
4. Generate the whole website, check it, and compare the list with that from step 1: every old address needs a rule.
5. Report what takes effect, as described in [addresses.md](addresses.md). Feeds are not covered by the rules. Name the old and the new address of the feed, so that the user can set up a redirect at the server if they want one.

**Back to one version:** the texts of a country are lost with its directory. Name them, ask, and add rules to the default version for its addresses.
