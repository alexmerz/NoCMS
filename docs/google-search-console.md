# Data from the Google Search Console

Which articles are found in Google, and which are not? What do people search for when they see your website? An optional module compares the data of the [Google Search Console](https://search.google.com/search-console/about) with your articles. Claude suggests what could be better, and changes what you agree to.

## Install the module

It is a plugin of its own. Without it, nothing of it is loaded.

```sh
claude plugin install nocms-google-search-console@nocms
```

If NoCMS has been installed for a while, update it first. Then start a new chat.

Until version 0.19.0, the module was called `nocms-search-console`. If you installed it under that name, run `claude plugin marketplace update nocms` and then the command above.

## Give access

Say: "Connect the Search Console." Your website needs a property there, which Claude helps you to create. Then you choose:

- **You export files** from the Search Console and give them to Claude. Switch on all four values above the diagram first: clicks, impressions, click rate and position. Nothing has to be set up, but the files show less.
- **You allow Claude to read.** This has to be set up once with your Google account and a project in the Google Cloud. You log in yourself, Claude gets only the right to read, and you can withdraw it at any time. After that, a question is enough, and Claude gets the current data itself.

## What Claude looks for

- Pages that are public, but not in the index of Google, or never shown
- Articles that get clearly fewer clicks than before
- Articles that are often seen but rarely clicked
- Queries for which an article is just behind the first results
- Several articles competing for the same query
- Questions and words your articles do not cover yet
- Old addresses that are still found, and pages on your domain from the time before NoCMS

Claude explains what may be behind it and suggests at most five improvements at a time. Nothing is changed or put online without your consent, and what you decline is not suggested again.

## Say, for example

- "How is my website doing in Google?"
- "Which articles should I improve first?"
- "What do people search for when they find the article about bread?"
- "Which articles are missing?"
- "Did the new title help?"

## What to expect

- **Little data says little.** With a new or small website, wait some weeks. Claude tells you when the numbers are not enough.
- **No promises.** Nobody outside of Google knows why a page is at a certain position.
- **Your visitors are not tracked.** The data comes from the search of Google. Nothing is added to your website, so you need no consent banner for it.
- **The data stays with you.** It is not stored in the website or its history. Only your decisions are, without search queries. What Claude reads is processed like everything else in your chat.
