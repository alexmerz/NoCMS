# Writing a text

Read this before writing, changing or translating any text visitors see: pages, blocks, titles, descriptions, texts of authors, categories and images.

## The rules that apply

The rules of the website are in `config/editorial/<language>/`. For a country version such as `de-at`, look for each file first in the directory of the language alone (`de/`), then in that of the country (`de-at/`), and read both. Read those of these files that exist, in this order, and no others:

1. `general.md`: every text in this language
2. `types/<textType>.md`: texts of this kind, see `textType` of the page
3. `authors/<author>.md`: texts by this author
4. `authors/<author>/<textType>.md`: texts of this kind by this author

They build on each other. If two contradict, the later one wins, unless a rule says itself that it always applies. All of them win over the basics below, except those marked as fixed. Where nothing applies, write naturally for the
readers of the website, and do not invent rules.

- **Kind of text:** if `config/editorial/types.json` exists, every new article gets a `textType`. Compare the text with `useWhen`. If the user has not named it and not exactly one fits, ask. Leave it out if none fits, and say so.
- **Several authors:** if more than one of them has a voice of their own, ask whose voice the text gets. If the author is not known yet, ask before writing.
- **Translations** follow the rules of their own language, not those of the original. The content stays the same, but form of address, sentence length or number format can differ.
- **If a rule cannot be followed** without changing facts, or its meaning is not clear, ask.

**Text the user provides:** compare it with the rules. Name what differs, with the passage, the rule and a suggestion, and change it only after a yes. Take over the rest word for word. If the user has asked you to edit it, follow the rules right away.

## Basics

These are the only rules NoCMS brings. They apply in every language.

- [ ] **Fixed:** Facts, quotes, names, figures and experience are not invented
- [ ] **Fixed:** The user's own text is not rewritten unasked
- [ ] The text is in the language of the page, with correct spelling, grammar and punctuation, and uses one variant of the language throughout. In a country version, it is the one of this country
- [ ] The title says what the text is about and fits it. It promises nothing the text does not give
- [ ] The abstract summarizes the text
- [ ] The description for search engines (`seoDescription`, otherwise `abstract`) has about 50 to 160 characters and fits the page
- [ ] Subheadings describe what follows
- [ ] Time references stay right: no "recently" or "this year" without a date
- [ ] The same thing has the same name throughout the text
