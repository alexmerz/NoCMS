# Several languages and domains

Every language has its own directory, for example `/en/` and `/de/`. One language is the primary one: its start page is also what
visitors see at your domain itself. Visitors can switch between the languages, and search
engines learn which pages belong together.

## Add a language

For example, if your website is in German so far:

> Add English as a second language. Translate all pages and articles, including navigation, categories, tags, author profiles, image descriptions and blocks. German stays the primary
> language. Keep both versions synchronized. Create the English versions as drafts first, so that I can check them.

When you are satisfied:

> Publish the English versions and check the website.

The existing addresses do not change. The new pages get addresses of their own in the new language.

- **Ask for drafts explicitly.** Synchronized versions share their status. Without this request, a translation of a published article is published as well.
- **Name words that should not be translated**, such as product names.
- **Check legal pages yourself**, such as the legal notice and the privacy policy.
- **With many articles**, start with the start page and two articles. If you like the style, let the rest follow.

You do not have to translate everything. A page can exist in only one language.

## The primary language

Your domain itself, such as `https://example.com/`, always shows content: the start page in the primary language. The same page is also at `/de/`, for example. Search engines are told that the address without a language
is the main one.

| You want | Say |
| --- | --- |
| Another primary language | "Make English the primary language." |
| The address with the language as the main one | "The canonical URL of the start page should be /de/." |
| No content at the domain itself, only a redirect to `/de/` | "The domain should only redirect to /de/." Not recommended, so Claude asks again |

## Several domains

If you have more than one domain, such as `example.com` and `example.de`, Claude asks during the setup what visitors should see there. You can also decide it later:

| | The domain leads to the website | A language at its own domain |
| --- | --- | --- |
| Visitors of `example.de` | Get to `https://example.com/de/` | See the German pages at `https://example.de/` |
| Address that counts for search engines | `https://example.com/de/…` | `https://example.de/de/…` |
| Choose it if | You want one website at one address. Suggested in most cases | The domains stand for markets or brands of their own |
| Your hosting needs | A redirect for the whole domain | A directory of its own for each domain |
| Say | "example.de should lead to the German pages." | "The German pages should be at example.de." |

- **Every page has exactly one main address.** It is used in links, for search engines and in the sitemap, even if your server shows the page elsewhere as well.
- **Not every server can do both.** Claude stores what you want, and says what does not work yet and what you can set up with your provider.
- **Every domain needs a certificate for HTTPS,** also one that only redirects.
- **Changing it later changes addresses.** The old ones have to redirect for a long time, so it is best to decide before the website goes online.
- A country domain such as `.de` tells search engines that the pages are made for this country. That can be a disadvantage if you have readers of the same language elsewhere.

## Versions for countries

German in Vienna is not German in Berlin, and Spanish has many homes. If you want pages of their own for several countries, say it during the setup or later:

> Add a version for Austria. Our German pages stay the default version.

One version of each language is the **default version**. You decide which one. The other countries show its texts wherever they have none of their own, so you only write what differs: a price, a contact, a legal page, or a whole article.
If a page is not meant for a country, say "Do not show this page in Switzerland."

| You want | Addresses | Consequence |
| --- | --- | --- |
| One version for all countries | `/de/` | Nothing to do. You can add countries later |
| Countries next to the present language | `/de/`, `/de-at/`, `/de-ch/` | No present address changes. Suggested if your website is online already |
| Every version with its country | `/de-de/`, `/de-at/`, `/de-ch/` | If `/de/` is online already, all its addresses change and have to redirect for a long time |

- **Search engines list the default version** as long as a country only shows its texts. If you want to be found in a country, it needs texts of its own, at least on the most important pages.
- **Visitors choose their version themselves.** They are not redirected by their location, because search engines advise against it.
- **A country can have its own domain**, such as `example.at`, see above.
- **Latin America as a whole** is not a country for search engines. Use single countries, or Spanish without a country as the default version.

## Synchronized or independent

You decide this for each article:

| | Synchronized | Independent |
| --- | --- | --- |
| Meant for | Translations | Articles with different content for each language |
| When you change one version | Claude carries the change over to the others | The others stay as they are |
| Say | "Keep both versions synchronized" | "Separate the language versions of this article" |

The details are in [variants.md](../agent/skills/create-page/references/variants.md).
