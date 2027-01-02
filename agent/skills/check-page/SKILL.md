---
name: check-page
description: Checks a NoCMS website or single pages for differences between source and output, dead links, missing metadata, incomplete languages, accessibility and content problems, has texts read by an independent agent, and writes a report. Use it when a website with data/site.json and www-public/ should be checked, before publishing, and after changes made by create-page.
---

**In Codex**, resolve the `CLAUDE_PLUGIN_ROOT` placeholder in all instructions and commands to the absolute path of `../..` from this installed skill directory. Quote paths and keep the website as the working directory.

# Check pages

This skill finds and reports problems. Apart from its report, it changes nothing.

## Steps

1. **Set the scope.** Check the whole website in all languages unless told otherwise. After a
   change, check only the affected pages, and other files the change affects.
2. **Read the customizations.** If the website has a `config/` directory, read its files, except those in `config/editorial/`, and
   `${CLAUDE_PLUGIN_ROOT}/skills/customize/references/customization.md`. Its rules are part of the
   check and replace the defaults they contradict.
3. **Run the check program** if Node.js 18 or newer is there. Without it, the checklists below do the same, so do not ask the user to install it.

   ```text
   node "${CLAUDE_PLUGIN_ROOT}/skills/check-page/scripts/check.mjs" <directory of the website>
   ```

   - It needs no packages, changes nothing and always checks the whole website. `--only <part of a path>`, also several times, shows only the findings for these files and counts the others.
   - `--online` also opens the links to other websites. Use it when the whole website is checked. Otherwise they are "Not checked".
   - Its findings are facts about the files, but rules in `config/` can explain them, for example a shorter feed. Leave those out and say why.
   - Do what it lists under "Left for you". Then work through [references/accessibility.md](references/accessibility.md), [references/content.md](references/content.md), and leave out the lists under 4.
4. **Only if the program is not possible,** or stops without a result, work through all checklists:
   - [references/technical.md](references/technical.md), which refers to
     `${CLAUDE_PLUGIN_ROOT}/skills/create-page/references/` for the data format, including the files it names under "Read only when needed", and addresses
   - [references/accessibility.md](references/accessibility.md)
   - [references/content.md](references/content.md)
   - `${CLAUDE_PLUGIN_ROOT}/render/<render>/CHECKS.md` for the output. `render` in `data/site.json`
     names the render module. Its `RENDER.md` describes how the output should look. If the module
     does not exist, report an error and list the output under "Not checked"
   - the section "Checks" in `${CLAUDE_PLUGIN_ROOT}/store/<store>/STORE.md`, when the whole website is checked. `store` in
     `data/site.json` names the store module

   Check everything that can be counted or compared (links, required fields, file lists) with a
   short script outside the website instead of by reading. The names at the beginning of the items are only for the program.
5. **Texts:** language, style, structure and quality are checked with the `review-text` skill, by an agent that has not written them. When a text gets published or a published one was reworded, always do this. When the whole website is checked, ask whether all texts should be read
   as well, and name their number. Otherwise list them under "Not checked".
6. **Write a report** if the whole website was checked or the user wants one:
   `reports/YYYY-MM-DD.md`. If the file exists, append `-2`, `-3` …
7. **Summarize:** errors first, then ask whether they should be fixed. Fixing is the job of
   `create-page`. The findings on texts and the quality of articles come last. They are never a reason to hold back a publication.

Write the report and the summary in the user's language.

## Severity

- **Error:** The page is broken, wrong or unusable for some people. Fix it before publishing.
- **Note:** An improvement. The page can be published anyway.

## Report

```markdown
# Check report YYYY-MM-DD

Scope: …
Result: X errors, Y notes

## Errors

- `data/pages/en/file.md`: what is wrong, what to do

## Notes

## Texts

## Quality

## Not checked

- What was left open and why
```

Leave out empty sections. "Not checked" is required as soon as any item of the checklists was
skipped. Never present something as checked that was not.
