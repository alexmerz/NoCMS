---
name: editorial
description: Manages the rules for the texts of a NoCMS website, such as style, wording, form of address, structure, kinds of text (news, report, personal blog post) and the own voice of an author. Use it when the user wants to import a style guide or a set of rules from a person or another tool, adds, changes or removes a rule on how texts are written, wants to define a kind of text or a voice, or asks which rules apply to a text. It does not write pages (create-page) and does not check them (review-text).
---

**In Codex**, resolve the `CLAUDE_PLUGIN_ROOT` placeholder in all instructions and commands to the absolute path of `../..` from this installed skill directory. Quote paths and keep the website as the working directory.

# Rules for texts

NoCMS brings only the few basics in [references/writing.md](references/writing.md). All other rules belong to the user, who writes them, has them written, or imports them from people and other tools. Never make up rules, and never add
ones you find useful. If something is missing, say so.

Where the rules are, how they build on each other and which one wins is described in [references/rulebook.md](references/rulebook.md). Read it first. The ground rules, the store module and the steps sync, check, record and report of the
`create-page` skill apply here as well. Talk to the user in their language, and write every rule in the language of the texts it is for.

## Import rules

Follow [references/import.md](references/import.md), whatever the source is: a file, a text in the chat, a style guide, or the result of another tool.

## Add or change a rule

1. **Is it a rule?** If the user corrects a text ("do not write 'moreover' all the time"), ask whether this is about this text only or a rule from now on. Do not store anything unasked.
2. **When does it apply?** Always ask, unless the user has said it clearly. Offer only what makes sense for this website, in plain words: all texts in a language, one kind of text, one author, or one author in one kind of text. With several
   languages, ask for which ones, and with country versions, whether for all countries or only for one. A rule for one language is never carried over to another on its own: what is right in German can be wrong in English.
3. **Compare** with the present rules, in all files that apply together with the new one. The same rule is there already: say so. It contradicts one on the same level: show both and ask which one stays. It differs from a more general one: say that it wins there.
4. **Write it down** in the file for this place, near related rules, in the language of the texts and in the user's words. Make it concrete enough to tell whether a text follows it, and ask if it is not ("write better"). An example helps.
5. **Existing texts** do not change. Say roughly how many are concerned, and offer to check them with the `review-text` skill.
6. Record, and report the rule, where it applies and what it replaces.

To remove a rule, name where it applies and what applies instead.

## Kinds of text and voices

- **A kind of text**, such as news or a personal blog post, is defined in `config/editorial/types.json`. Do this only if the user wants different rules for it, and ask when a text is of this kind (`useWhen`). Afterwards, name the existing articles that seem to
  fit, and set `textType` only for those the user confirms.
- **The voice of an author** needs a profile in `data/authors/`. Take over only what the author or the user says. If they want you to derive it from existing texts, use only texts by this person, show the result as a suggestion with a passage for
  each rule, and store what the user confirms. Never imitate a person who has not agreed. Ask once if it is not the user.

## Show the rules

Name the files that apply to a text, in their order, with a short summary and what replaces what. For a new text, ask for its language, kind and author if they are not clear.
