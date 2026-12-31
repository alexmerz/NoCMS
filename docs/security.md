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
- whether there is a way without it, such as a normal link, a copy on your own server or a preview that loads after a click
- whether your **privacy policy** probably has to name it, and whether your **consent tool** (CMP) has to know it

You decide. Claude notes the provider, the purpose and what is still open in `data/third-party.json`, and reminds you before the website goes online. If you remove the service, Claude reminds you of the privacy policy and the consent tool again.

> This is no legal advice. What is required depends on your country and the case. Claude names the facts, but does not write legal texts on its own. If in doubt, have it checked.

NoCMS brings no consent tool. Without services from others, you often do not need one for the website itself.

## Say, for example

- "Which other servers does my website contact?"
- "Replace the fonts from Google with copies on my own server."
- "Show the video only after a click."
- "The privacy policy names the map now."
