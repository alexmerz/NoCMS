# Data from the Bing Webmaster Tools

Does Bing find your pages, and what do people search for there? An optional module compares the data of the [Bing Webmaster Tools](https://www.bing.com/webmasters) with your articles. Claude suggests what could be better, and changes what you agree to.

It works like the module for the [Google Search Console](google-search-console.md), and you can use either or both.

## Install the module

It is a plugin of its own. Without it, nothing of it is loaded. It needs Node.js on your computer.

```sh
claude plugin install nocms-bing-webmaster-tools@nocms
```

If NoCMS has been installed for a while, run `claude plugin marketplace update nocms` and update it first. Then start a new chat.

## Give access

Your website has to be added to the Bing Webmaster Tools and verified there. Then say: "Connect the Bing Webmaster Tools." Claude leads you through these steps:

1. You create an access there, in the settings under "API Access". You need no project in a cloud.
2. You run a command in your terminal, and enter what Bing gave you there. **Never write it into the chat.**
3. You allow the access in your browser and copy the address you land on into the terminal.

Claude only gets the right to read. The login stays in your home directory on this computer, covers all your websites at Bing, and is renewed by itself. You can withdraw it at any time by deleting the access at Bing.

## What Claude looks for

- Pages Bing could not load, does not know, or has not visited since the last change
- Articles that get clearly fewer clicks than before, or are often seen but rarely clicked
- Queries for which an article is just behind the first results
- Several articles competing for the same query
- Questions and words your articles do not cover yet
- Old addresses that are still found, and pages on your domain from the time before NoCMS

Claude suggests at most five improvements at a time. Nothing is changed or put online without your consent, and what you decline is not suggested again.

## Say, for example

- "How is my website doing in Bing?"
- "Does Bing have problems with my pages?"
- "What do people search for in Bing when they find the article about bread?"
- "Did the new title help in Bing?"

## What to expect

- **Small numbers.** Bing is used less than Google, and a new website has no numbers for some weeks. Problems with your pages can be found before that.
- **Less detail than at Google.** Bing counts by the week, decides how far back the data goes, and does not say whether a page is in its index.
- **Citations by Copilot** are only shown by Bing itself. If you export them there, Claude can look at the file.
- **Your visitors are not tracked.** The data comes from the search of Bing. Nothing is added to your website, so you need no consent banner for it.
- **The data stays with you.** It is not stored in the website or its history. Only your decisions are, without search queries. What Claude reads is processed like everything else in your chat.
