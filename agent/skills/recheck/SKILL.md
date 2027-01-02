---
name: recheck
description: Keeps the content of a NoCMS website up to date. Use it when the user wants to be reminded to look at an article again, on a date or after a period such as "in 6 months", asks which articles are due or outdated, or wants to check whether an article is still current. It is about the content over time, not about technical errors (check-page).
---

**In Codex**, resolve the `CLAUDE_PLUGIN_ROOT` placeholder in all instructions and commands to the absolute path of `../..` from this installed skill directory. Quote paths and keep the website as the working directory.

# Keep content current

`recheck`, `recheckFrom` and `recheckNote` are described in
`${CLAUDE_PLUGIN_ROOT}/skills/create-page/references/recheck.md`. They are internal. The ground rules, customizations, store module and the steps sync, check and
record of the `create-page` skill apply here as well. Talk to the user in their language.

This has nothing to do with `reviewedBy`: that is an expert confirming the content to the readers.

## Set a date

1. Turn what the user says into a point in time or a period. "On March 1" is a point in time, "in 6 months" and "every 6 months" are periods. If a period should apply only once, use the
   point in time instead.
2. With a period, set `recheckFrom` to the current time. If the content is unpublished, leave it out: the period starts with the first publication.
3. Name the resulting date in the report. Nothing needs to be generated.

If the user wants a period for all articles or a category, set it for the existing ones after confirmation, and add a rule for new ones with the `customize` skill.

NoCMS sends no reminders by itself. Say so when a date is set for the first time: due content is named when the user asks or has the website checked.

## Show what is due

Compute the due date of all pages, articles and blocks. Show first what is due, the longest overdue first, then what comes next. Name the title, the due date in
the time zone of the website, and the note. Synchronized variants are one entry. Mention how many articles have no date, without listing them unless asked.

## Check content

1. Read the content and `recheckNote`. Look for what may have changed: figures, prices, names, versions, laws, events, time references such as "currently", and
   whether the `searchIntent` is still answered.
2. Open the `sources` and external links, if possible, and compare. Look for newer information. Without network access, say what you could not check.
3. Report what is still right, what is outdated, with a suggested wording and its source, and what only the user can know. Change nothing yet.
4. Make the changes the user agrees to with the `create-page` skill. If they matter to readers, suggest an entry in `changes`.
5. **Finish the check** once the user confirms that the content is current. Set `accessed` of the sources you really opened. With a period, set `recheckFrom` to the
   current time. With a point in time, ask for the next one, and remove the fields if there should be none. Record it, even if nothing else has changed, with the
   result as the reason.

Never move the date without a check just because it is overdue. If the user wants to postpone it, do so and say in the reason that nothing was checked. A check without
changes is no reason for a newer date on the page: visitors and search engines see a new date only through `changes`.
