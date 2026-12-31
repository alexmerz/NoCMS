# Code and content from others

HTML, CSS and JavaScript can do more than show something: a script can read what visitors type, and everything that is loaded from another server tells that server who visits your website. NoCMS therefore has two rules.

## Code in texts only with your confirmation

| Where | HTML, CSS and JavaScript |
| --- | --- |
| Design, in `design/` | Allowed. You say what the website should look like, and Claude writes the code for it |
| Pages, articles and blocks | Only if you ask for it expressly, for example "Insert this embed code", and confirm it after Claude has explained what it does |

If a text you paste or import contains code, Claude leaves it out and asks. What you have confirmed is noted in the article. If the code changes, Claude asks again. The check reports code nobody has confirmed.

## A privacy check for everything from other servers

This applies to the design as well: fonts, maps, videos, counters, forms, scripts. Before anything of this kind is inserted, Claude tells you

- who the provider is and in which country, and which data it gets. The IP address is always among them
- whether it sets cookies or recognizes visitors, and whether it loads at once, after a click or only after consent
- whether there is a way without it, such as a normal link, a copy on your own server or an overlay that waits for a click
- whether your **privacy policy** probably has to name it, and whether your **consent tool** (CMP) has to know it

You decide. Claude notes the provider, the purpose and what is still open in `data/third-party.json`, and reminds you before the website goes online. If you remove the service, Claude reminds you of the privacy policy and the consent tool again.

> This is no legal advice. What is required depends on your country and the case. Claude names the facts, but does not write legal texts on its own. If in doubt, have it checked.

## Videos, posts and maps wait for a click

If your website has no way of its own to hold back embedded content, such as a consent tool, NoCMS puts an overlay in its place:

- It names the provider, such as YouTube or Instagram, links to its privacy policy and to the content itself. If you like, it shows a preview: a sentence, or an image such as a screenshot stored on your own website.
- Nothing is loaded from the provider until the visitor turns it on with a switch. This counts for all content from this provider on your website, and is only stored in the visitor's browser.
- The same switch turns it off again. A list at the end of the page shows everything that is turned on. You can also show it on the page with your privacy policy.

You decide who takes care of it: the overlay (default) or your consent tool. You can also name single servers that need no overlay. Their content then loads with the page, and Claude tells you what that means.

The overlay is no consent tool and keeps no proof of a consent. If visitors turn something off, cookies the provider has already set stay in their browser.

The page "Embedded content" of the [example website](../example.com/) shows it with two videos, a post and a map. Open the website through a local web server, because some embeds do not work from a file.

## What NoCMS does not do

NoCMS brings no consent tool. Without services from others, you often do not need one for the website itself.

## Say, for example

- "Which other servers does my website contact?"
- "Replace the fonts from Google with copies on my own server."
- "Insert this embed code, with a screenshot as a preview."
- "Our consent tool takes care of embeds, we need no overlay."
- "The map needs no overlay."
- "The privacy policy names the map now."
