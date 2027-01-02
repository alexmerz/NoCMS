---
name: review-text
description: Has texts of a NoCMS website checked by an independent agent for language, the style and structure rules of the website, the kind of text, the voice of the author, and quality. Use it before a text is published, after a published text was reworded, and when the user wants texts proofread or checked against the rules. Technical errors are the job of check-page, the rules themselves of editorial.
---

**In Codex**, resolve the `CLAUDE_PLUGIN_ROOT` placeholder in all instructions and commands to the absolute path of `../..` from this installed skill directory. Quote paths and keep the website as the working directory. For `nocms:text-reviewer`, start a fresh subagent without inherited chat context for each text. Give it the absolute path to `agents/text-reviewer.md` under the plugin root as its read-only instructions plus the inputs below. If unavailable, report the missing independent review.

# Independent check of texts

Whoever has written a text overlooks its weaknesses. Therefore, an agent that does not know this conversation reads it before it is published. This also applies to texts the user has written.

## When

- **Before a text is published** for the first time: every article, page and block, in every language
- **After a published text was changed**, if more than single words are different
- **When a text was changed from outside** and is published
- **On request**, also for several or all texts. For more than five, say how many texts will be read, because each one costs time and tokens, and ask first

Not for corrections of single words, for metadata without text, or if the user does not want it for this text. Then say in the report that it was not checked.

## Steps

1. **Collect the files** for each text: the source, and the files with its rules as listed under "The rules that apply" in `${CLAUDE_PLUGIN_ROOT}/skills/editorial/references/writing.md`. Name only those that exist. Synchronized language variants are texts of their own, because each has its own rules.
2. **Start the agent** `nocms:text-reviewer`, one for each text, several at the same time, at most four. Give it only the paths, all of them absolute:

   ```text
   Text: <website>/data/pages/en/articles/example.md
   Language: en
   Basics: ${CLAUDE_PLUGIN_ROOT}/skills/editorial/references/writing.md
   Rules, the later ones win: <website>/config/editorial/en/general.md, <website>/config/editorial/en/types/news.md
   Quality, only for articles and guides: ${CLAUDE_PLUGIN_ROOT}/skills/check-page/references/quality.md
   Answer in: <language of the user>
   ```

   Do not tell it who wrote the text, what you think of it, or what the user has decided before. If this agent is not available, use another one with a fresh context and the instructions in `${CLAUDE_PLUGIN_ROOT}/agents/text-reviewer.md`. If no agents are possible at all,
   go through the lists yourself and say clearly that the check was **not independent**.
3. **Look at each finding.** Does the passage exist, and does the rule say this? Leave out what is wrong. If two rules contradict each other, that is a question to the user for the `editorial` skill.
4. **Correct**
   - what you have written yourself: violations and language mistakes right away, suggestions if they are clearly better. Keep facts as they are
   - what the user has written: show the findings with the suggested wording and ask. Change nothing before
5. **Check again** only if a correction has rewritten whole paragraphs, and only once. What is still open then goes into the report.
6. **Report** as described below, together with the report of the task that led here.

## Report

- Who checked: an independent agent, or only you. It is a check by an AI, not a review by an expert: never set `reviewedBy` because of it
- Violations of rules, with the rule and what was done about them. Then language mistakes, then suggestions. Mention only the number of what you have corrected in your own text, with the most important examples
- For articles, the quality as described under "Report" in `quality.md`
- If the same finding appears in several texts, or the user rejects a finding because of a preference, ask whether it should become a rule or whether a rule should change

**The result never prevents publishing.** If the user has already asked for the publication, publish, correct what you may correct, and name what is open. Only wrong facts and invented statements are errors that have to be clarified before.
