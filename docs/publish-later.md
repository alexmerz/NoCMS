# Publish later

Say: "Publish this article on Monday at 9." The article stays unpublished until then. Claude checks it today, tells you which way fits your hosting, and asks once for your consent.

The same works for an article that is already public: "Show the new prices from January 1." Visitors see the present version until then.

> This is new and has not been tried out with a real hosting yet. Look at the website after the first planned publication.

## Who puts it online at that time

| Way | Your computer | Available with |
| --- | --- | --- |
| Your hosting | can be off | SFTP, if your hosting offers scheduled jobs (cron jobs). You enter the job there, Claude prepares it with you |
| The Google Cloud | can be off | Firebase Hosting with the plan Blaze. It can cause small costs |
| Claude, with a scheduled task | has to be on and online, with the Claude app open | SFTP and Firebase Hosting |
| You | – | Copying the files yourself. Claude can prepare them at that time and remind you |

If your hosting can do nothing on its own, Claude does it. If the computer is off at that time, the article comes late: depending on the app, at the next start, or when you work on the website again. Claude then asks you, unless the task is made up for on its own. If a late publication would be
wrong, say so: "Not after Friday."

A task within a chat only works as long as this chat stays open. Claude tells you which kind it uses.

**Try it out before:** start the scheduled task once by hand. Before the set time it changes nothing, but you see whether it needs a permission or a login. Otherwise it could wait for an answer at night.

## What you agree to

You agree to this article, this time, and what changes because of it, such as overview pages, the feed and the sitemap. Nobody asks again at that time. If anything else would change, for example because another page was edited and not uploaded, or a file would be deleted, nothing goes online, and
Claude tells you why.

So bring other changes online before, and do not be surprised if you are asked again after changing the article: your consent was for the text as it was.

## Show, move, cancel

- "Which articles are planned?"
- "Move it to Wednesday at 8."
- "Do not publish it after all."

Do this through Claude, not in the file: the time in the file does nothing by itself, and a task or job may be waiting elsewhere.

## Change a public article later

The new version is kept separately, in `data/planned/`. Until its time, the public article stays as it is and can still be corrected. Claude then asks whether the correction should also be in the new version. If the two no longer fit together, nothing goes online on its own.

- Language versions that are kept in sync change together.
- You decide whether readers see a note about the change. The date of publication stays.
- There can be one planned change for each article. Its address stays the same: a new one needs a redirect and removes the old page, so do that at the time itself.
- Only articles and pages can be planned, not blocks, the navigation or the design, because these change many pages at once.
