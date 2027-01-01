# What the findings mean

The kinds are the ones `compare.mjs` prints. Nothing below 50 impressions says anything, and with fewer than a few hundred on the whole website, say so and look only at `crawl` and `visit`.

| Kind | What it says | Look at | May help |
| --- | --- | --- | --- |
| `crawl` | Bing had a problem when visiting an address | Whether it still exists: open the address. `robots.txt`, the server, internal links to it | Correct the cause with `check-page` or `deploy`, or add a redirect or the status 410. Solved problems stay in the list for some days. If Bing reports malware, take it seriously: compare what is online with the output, and do not upload anything before it is clear |
| `visit` | Bing does not know the page, has not visited it, or not since the last change | Sitemap, internal links, how new the page is. A visit is not the same as being in the index, and Bing does not say whether a page is | Links from related articles, submitting the sitemap. With a new website, only patience |
| `unknown-address` | People see an address that NoCMS does not manage | **First whether it is still online,** see "Pages from another time" below. If not, whether it ever existed: the history knows old addresses | If it is gone: a redirect to the page about the same thing, or the status 410. Never to the start page only to have a target |
| `old-address` | A redirected or removed address is still shown | Whether the rule takes effect on the server | Usually only patience |
| `noindex` | A page is shown although it should not be | Since when it is `noindex` | Usually only patience. Or was `noindex` a mistake? |
| `decline` | Clearly fewer clicks than in the time before | The reason in the line, the season, whether the content is outdated | The `recheck` skill, more complete answers. Nothing, if it is the season |
| `few-clicks` | Clicked less than other pages of this website at the same positions | Title and description against the queries: do they say what the page answers? | A more precise title or description. The comparison is only with this website, there is no generally normal rate |
| `nearly-there` | Shown often, just behind the first results | Whether the page really answers the query, or only mentions it | Answer this question more completely, link to the page from related articles. Not every query fits |
| `same-query` | Several pages of one language are shown for the same query | Whether they have the same `searchIntent` | Merge them, or tell them apart in title and purpose. Two pages with different answers can be right |
| `other-words` | People search with words the page does not contain | Whether it is another word for the same thing, a question left open, or something else entirely | Use the word of the readers, add a section, or suggest an article of its own. Other spellings and forms of a word are no reason |
| `invisible` | Public for longer than the period, but not among the pages Bing names | First `--inspect`. Bing only names the top pages, and not how many, so this alone proves nothing | Links from related articles, a clearer purpose. Pages like a legal notice belong here and are fine |

## Pages from another time

A domain often has pages that were never brought into NoCMS: an old website, documentation, another program. They can be what people really look for. If they are online, look at them, and suggest one of these ways for each group: **leave** them, **bring them into NoCMS** with redirects, **redirect** them to a page about the same thing, or **remove** them with 410. Say how many visitors would be lost.

Before anything is changed or removed, ask what it is for, and make a backup: these files are not in the history.

## What no program can judge

- **Purpose:** does what people search for fit the `searchIntent` of the article? `--page <address>` shows all queries of a page.
- **Missing topics:** queries that no page answers and that fit the website. Check whether an existing article could answer it instead. Ideas are no assignment: the user decides, and provides or confirms the facts.
- **Languages and countries:** the wrong version of a page for a query points to `hreflang` or to a missing translation.

## Limits of the data

- Bing names only the most important queries and pages, without saying where it stops. The sums are therefore smaller than in its own overview.
- It counts queries and pages by the week, and the position is an average. A change by less than one position says nothing.
- The line "In everything of Bing" also contains chat, images, videos and news, so it does not fit the other sums.
- A comparison of two periods shows no reason. For changes that were `done`, the program only shows both periods. Say "since then", not "because of it".
