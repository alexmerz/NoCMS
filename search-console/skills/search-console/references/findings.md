# What the findings mean

The kinds are the ones `compare.mjs` prints. Without the program, look for the same things yourself. Nothing below 50 impressions says anything, and with fewer than a few hundred on the whole website, say so and stop.

| Kind | What it says | Look at | May help |
| --- | --- | --- | --- |
| `index` | Google has not indexed the page, chose another address, could not load it, or has not seen the last change | The reason it gives, `canonical`, `robotsIndex`, internal links, whether the page is online | Correct technical causes with `check-page`. "Crawled, not indexed" often means that the page offers little of its own. A last visit before the last change needs only time |
| `unknown-address` | People see an address that NoCMS does not manage | **First whether it is still online,** see "Pages from another time" below. If not, whether it ever existed: the history knows old addresses | If it is gone: a redirect to the page about the same thing, or the status 410. Never to the start page only to have a target |
| `old-address` | A redirected or removed address is still shown | Whether the rule takes effect on the server | Usually only patience |
| `noindex` | A page is shown although it should not be | Since when it is `noindex` | Usually only patience. Or was `noindex` a mistake? |
| `decline` | Clearly fewer clicks than in the time before | The reason in the line. "Further down": is the content outdated, are others better? "Shown less often": is the season over? "Clicked less": does Google show an answer itself, or another title? | The `recheck` skill, more complete answers, a new example. Nothing, if it is the season |
| `few-clicks` | Clicked less than other pages of this website at the same positions | Title and description against the queries: do they say what the page answers? | A more precise title or description. The comparison is only with this website, there is no generally normal rate |
| `nearly-there` | Shown often, just behind the first results | Whether the page really answers the query, or only mentions it | Answer this question more completely, link to the page from related articles. Not every query fits |
| `same-query` | Several pages of one language are shown for the same query | Whether they have the same `searchIntent` | Merge them, or tell them apart in title and purpose. An overview next to an article, or two pages with different answers, can be right |
| `other-words` | People search with words the page does not contain | Whether it is another word for the same thing, a question left open, or something else entirely | Use the word of the readers, add a section, or suggest an article of its own. Other spellings and forms of a word are no reason |
| `invisible` | Public for longer than the period, but never shown | First the state in the index. Internal links, and whether anybody searches for this at all | Links from related articles, a clearer purpose. Pages like a legal notice belong here and are fine |

## Pages from another time

A domain often has pages that were never brought into NoCMS: an old website, documentation, another program. They can be what people really look for, so do not treat them as rubbish. If they are online, look at them, and suggest one of these ways for each group:

- **Leave them.** Costs nothing. Suggest small repairs if something is broken
- **Bring them into NoCMS** as articles, with redirects from the old addresses. For content that is still useful or belongs to what the website is about
- **Redirect** to a page about the same thing, or **remove** with 410. For content nobody needs. The visitors it has are lost then, say how many

Also look for what they load from other servers, such as advertising, counting pixels, styles or fonts, and whether the privacy policy names it. Look for an outdated legal notice as well. Before anything is changed or removed, ask what such an element is for: a counting pixel can belong to a payment for the author, for example. These files are not in the history, so make a backup first.

## What no program can judge

Compare as well:

- **Purpose:** does what people search for fit the `searchIntent` of the article? `--page <address>` shows all queries of a page. If most ask something else, either the text or the `searchIntent` should change. Suggest which one.
- **Missing topics:** queries that no page answers and that fit the website. Suggest an article with a purpose of its own, and check whether an existing one could answer it instead. Ideas are no assignment: the user decides, and provides or confirms the facts.
- **Languages and countries:** the wrong version of a page for a query points to `hreflang` or to a missing translation.

## Limits of the data

- The position is an average over all people, places and days. A change by less than one position says nothing.
- Google leaves out rare queries. The sums of the queries are therefore smaller than those of the pages.
- The newest days are missing, because they are not final.
- Clicks and impressions of a page with several addresses, for example with parameters, are added up.
- A comparison of two periods shows no reason. For changes that were `done`, the program only shows both periods. Say "since then", not "because of it".
