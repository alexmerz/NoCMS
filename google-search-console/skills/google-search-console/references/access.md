# Get the data

There is more than one way. Explain in plain words what each needs, recommend one, and let the user decide.

| Way | Good for | Limits |
| --- | --- | --- |
| **The user exports files** from the performance report | A first look, small websites, users who do not want to give access | At most 1,000 rows per table. Queries and pages are not connected, except in exports filtered to one page |
| **Read access** through the interface of Google (API) | Looking regularly, many articles | Has to be set up once: a project in the Google Cloud, the Search Console API activated in it, a login |
| **A connection the user already has,** such as a connector of their Claude app | If it is there anyway | Only what it offers. Bring its data into the format of `fetch.mjs`, or compare by hand |

Which steps are necessary depends on the computer, the account and what Google shows at the moment. Work them out for this user, look them up instead of remembering them, and explain them one by one.

## Before: the website in the Search Console

The website needs a property there, and the account of the user needs access to it. If there is none, the user creates and verifies it. They do this themselves, you explain it.

- A **domain property** (`sc-domain:example.com`) covers all addresses with `http`, `https` and subdomains. It is verified with an entry at the provider of the domain, and nothing has to change on the website. Recommend it if the user can make such an entry.
- An **URL-prefix property** (`https://example.com/`) covers only addresses that begin like this. With several domains, each needs its own property.
- Verifying through a tag manager or analytics would bring code of a third party onto the website. Advise against it. A file or a meta tag of Google works without that, but has to stay in the output for good: it belongs into the design, with the `nocms:render` skill.
- A new property has no data for the time before. The first numbers need some days, meaningful ones some weeks. Suggest submitting the address of the sitemap there.

## Files from the user

In the performance report for search results, with a period of at least 28 days and, if they like, a comparison with the time before. The export as CSV contains one file per table. You need the ones with the pages and the queries. All four values must be switched on above the diagram before: clicks, impressions, click rate and position. Headings and names of the files are in the language of the user, so look into them. The first and last day are in the file of the diagram, give them to `compare.mjs` as `--period`. For single articles worth a closer look, an export filtered to this page connects it with its queries.

The files stay outside of the website. Offer to delete them afterwards.

## Read access

Goal: a short-lived access token of the user for exactly this right: `https://www.googleapis.com/auth/webmasters.readonly`. More is never needed. Submitting sitemaps or asking for indexing is done by the user in the Search Console.

- The user logs in themselves, in their browser. Never ask for a password or a token, never show one, and never let one appear in a command, a file of the website or the chat. Hand it over from the program that holds the login directly to `fetch.mjs`, through standard input.
- Use a tool that is already there if it can do this. Install nothing unasked.
- Do not create a key file of a service account: it would be a permanent password on the disk.

There are two ways to such a token. Recommend the first one if the user has a login for the Google Cloud on this computer, or wants to look regularly:

- **An account that only reads.** A service account without a key and without any role in the project, whose address the user adds in the Search Console under the users of the property, with the lowest permission that is enough. The user gets the role Service Account Token Creator on this one account. With `--as <service account>`, `fetch.mjs` takes the normal login for the Google Cloud and uses it only to get a token of this account for an hour. Nothing has to be repeated as long as that login is valid. Store the address in `serviceAccount`
- **A login of the user themselves** for the right to read, with an app of one's own in the project. Without a service account, but with a consent screen

Creating accounts, activating APIs and giving rights changes the project of the user: name each step and get their consent, or let them do it.

- An app of one's own in the project needs a consent screen, and its login may end after some days as long as it counts as being tested. Say so.
- The API is free of charge. If Google asks for a billing account or shows costs, stop and tell the user.
- Tell the user where they can withdraw the access again: in their Google account.

```text
<command that prints the token> | node "${CLAUDE_PLUGIN_ROOT}/skills/google-search-console/scripts/fetch.mjs" --list
<command that prints the token> | node "${CLAUDE_PLUGIN_ROOT}/skills/google-search-console/scripts/fetch.mjs" --property <property> --out <file outside of the website>
```

It only reads, and sends the token to nobody but Google. The beginning of the file describes the options. Use the shell in which a pipe passes the text on unchanged. Several properties need several files, which are then compared together. Do not ask for the same data again and again: large requests count towards a quota.

- **Period:** 28 days and the 28 days before are a good start. With few visitors, take 90. With content that depends on the season, compare with the year before (`--against year`).
- **State in the index:** `compare.mjs … --inspect-list` prints the public pages nobody saw. Give this list to `fetch.mjs` with `--inspect`, and compare again. For more than 100 addresses, begin with the most important ones.

## Privacy

This changes nothing for visitors of the website: Google collects this data in its search, not on the website. So neither the consent tool nor, as a rule, the privacy policy has to change. That is not legal advice. If the user is unsure, they should ask someone who can give it.

The data is still confidential: it shows what the website lives on, and queries can contain names. Keep it outside of the website, do not put queries into reports, commits or texts that others can read, and offer to delete the files when you are done.
