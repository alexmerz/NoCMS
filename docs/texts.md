# Rules for your texts

You decide how your texts sound. NoCMS brings only a few basics that hold in every language: nothing is invented, spelling and grammar are right, title and summary fit the text. Everything else comes from you, for example from your style guide,
from an agency or from another tool.

## Three levels

| Level | Applies to | For example |
| --- | --- | --- |
| Language | All texts in this language | Form of address, terms, number formats, typical mistakes to avoid |
| Kind of text | News, reports, personal blog posts, or whatever you define | "News begin with the most important fact." |
| Author | Texts by one person, if you like only for one kind of text | "Jane writes short sentences and tells what went wrong." |

They build on each other. If two rules contradict, the more specific one wins: the voice of an author before the kind of text, and this before the language.

The rules are written in the language of the texts they are for. What is right in German can be wrong in English, so every language has its own. If your website has [versions for countries](languages.md#versions-for-countries), a rule can apply to the language in all countries, or only to one of them.

## Import rules

Say "Import this style guide" and attach the file or paste the text. Claude sorts the rules, asks where something is unclear, and shows you the plan before anything is stored: which rule goes where, what contradicts your present rules, and what
cannot be taken over.

## Change rules while you work

Say it when you notice something: "From now on, no exclamation marks." Claude asks when the rule should apply: to all texts in this language, to one kind of text, or only to one author. If you only want to change the text in front of you, nothing is stored.

"Which rules apply to this article?" shows you the present state.

## Who checks the texts?

Before a text is published, an independent agent reads it. It does not know your conversation with Claude and cannot change anything. It checks your rules, the language and the quality. This also happens with texts you have written yourself.

- Claude corrects its own texts. For yours, it shows the findings and asks.
- The result never keeps you from publishing.
- It takes some time and tokens for each text. If you do not want it for a text, say so.
- It is a check by an AI, not a review by an expert, and is never shown as one on the website.

## For other tools

The rules are ordinary Markdown files in `config/editorial/`, which other programs and people can write as well. The format is described in [rulebook.md](../agent/skills/editorial/references/rulebook.md).
