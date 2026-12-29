# Several languages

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

## Synchronized or independent

You decide this for each article:

| | Synchronized | Independent |
| --- | --- | --- |
| Meant for | Translations | Articles with different content for each language |
| When you change one version | Claude carries the change over to the others | The others stay as they are |
| Say | "Keep both versions synchronized" | "Separate the language versions of this article" |

The details are in [variants.md](../agent/skills/create-page/references/variants.md).
