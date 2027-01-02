---
name: publish-later
description: Publishes a page or article of a NoCMS website, or a change to a public one, at a set time. Use it when the user names a future time, such as "publish this on Monday at 9" or "show the new prices from January 1", wants to see, move or cancel planned publications, when the time of a planned one has come or was missed, and when a scheduled task calls it.
---

**In Codex**, resolve the `CLAUDE_PLUGIN_ROOT` placeholder in all instructions and commands to the absolute path of `../..` from this installed skill directory. Quote paths and keep the website as the working directory. Where the workflow names Claude as the scheduler, use Codex. For scheduled tasks use a supported one-time Codex automation if available. Confirm creation before reporting a schedule.

# Publish later

`publishAt` is the time at which something should be public: in the metadata of an unpublished page or article, or of a planned version of a public one, see "Changes to public content". The field only stores the wish: something has to act at that time. What this can be depends on the backend module.

The ground rules, customizations, store module and the steps sync, check and record of the `create-page` skill apply here as well, and for everything that goes online the `deploy` skill. Talk to the user in their language.

## Who acts at that time

`schedule` in the "Requirements" of the backend module says what the server or service can do:

| `schedule` | Way |
| --- | --- |
| `yes` | The service puts a prepared state online. The computer of the user can be off. The module describes how |
| `user` | The same, but the user has to set up a part of it, such as a scheduled job at their hosting |
| `no`, also if the value is missing | Claude publishes at that time, see "A task for Claude" |

Tell the user which ways are possible for them, what each needs and how exact it is, recommend one and let them decide. They can choose the task for Claude even if the server could do it.

If neither works, for example because the computer is off at that time and the server can do nothing, say so. The time can still be stored: the content is then published as soon as the user works on the website again and agrees. Never let a time look safe that nobody acts on.

### A task for Claude

Find out what this environment offers for a task at a certain time, and look up its limits instead of guessing. Typical ones:

| Way | Works only if |
| --- | --- |
| A scheduled task of the app that is kept after the chat is closed | the computer is on and the app is open. Often made up for at the next start |
| A task within this chat | this chat stays open. Only for the next few hours |

- Use a task that runs **once**, at `publishAt`. One task covers everything with the same time. Name it so that it can be found again, with the name of the website and the time.
- The task knows nothing of this chat. Its text names: the directory of the website, the ids, `publishAt` and `lastModified` of each content, the target, what the user has agreed to, and the instruction to follow "When the time has come" of this skill, `nocms:publish-later`.
- Nobody may be there to answer. If a step needs a permission, the task waits. Suggest starting it once by hand before: as long as the time has not come, it only makes a plan and changes nothing, and the user sees which permissions and logins it needs. Never extend permissions yourself.
- Say plainly what happens if the computer is off, asleep or offline at that time.

## Plan a publication

1. **Time.** Turn what the user says into a point in time in the `timeZone` of the website, and name it with day, date and time. Without a time of day, ask. It has to be in the future, otherwise publish now. Only pages, articles and changes to them
   can be planned, not blocks, navigation, settings or design, which act on many pages.
2. **Finish the content now.** Everything that needs judgement happens today: the check with the texts read by the `review-text` skill, missing fields, layout, images. Links to other unpublished content work only if that is public by then. Public pages cannot link to the planned content before. Suggest such links for afterwards, they are a change of their own. If it uses an unpublished block, ask.
   Synchronized language versions get the same time. With others, ask.
3. **Choose the way** as described above.
4. **Ask for the consent in advance.** Name the content, the time, the target, and what goes along with it: overview and archive pages, start page, feed, sitemap and other pages that change because of it are replaced on the server. Say that nobody asks again at that time. This consent covers exactly this, no deletion, no
   other change and no other time. If the user only wants to be reminded, or to agree at that time, the task does only that.
5. **Store** `publishAt`. `status` stays `unpublished`, and `lastModified` is set as usual. Record it with the store module.
6. **Set up** the task or what the backend module describes. If that fails, say so, and do not report the publication as planned.
7. **Report** the time, the way, what has to be the case at that time, and how to move or cancel it.

If other changes to the website are not online yet, recommend bringing them online before. Otherwise the task stops, because nobody has agreed to them.

## Changes to public content

The public version stays as it is and is generated as usual. The new one is a complete file of its own at the same path below `data/planned/` instead of `data/pages/`, such as `data/planned/en/articles/prices.md`. It is never generated from there. There is at most one for each page.

- It has all fields of the public version with the values that should apply afterwards, except: `status` is `unpublished`, `publishAt` is the time, and `basedOn` is the `lastModified` of the public version it was made from.
- `id`, `type`, `slug`, `primaryCategory`, `variantGroup`, `synchronized`, `firstPublished` and `displayPublished` stay the same. A new address cannot be planned, because the old file would have to be deleted and needs a redirect. Suggest doing that by hand at that time.
- Links and image paths are written as in `data/pages/`. A new image gets a new file name: replacing the file would change the public page at once.
- Ask whether readers should see the change, as with every change, see `public-changes.md` of the `create-page` skill. The date of a new entry in `changes` is `publishAt`.
- Synchronized language versions are planned and switched together: each gets a file with the same `publishAt`. If they are not synchronized, plan only the one the user means.

**If the public version changes in the meantime,** `basedOn` no longer fits, and the planned version would undo that change. So with every change to a page that has a planned version, ask whether it should be part of that too, carry it over if so, and then set `basedOn` to the new `lastModified`. The planned version
is a changed text then, see "Show, move and cancel". If the page is unpublished, removed or gets another address or file name, first decide with the user what happens to the planned version.

The steps "Plan a publication" and "When the time has come" apply to both. When asking for the consent, show what will be different.

## When the time has come

For a task, and for the user asking about content that is due. Stop whenever something differs from what was agreed: change nothing online, leave the content planned, and report what is missing. An unattended task never guesses and never chooses the bigger step.

1. **Look.** Read the content again. If `publishAt` is missing or later than now, it was cancelled or moved. If `status` is `published`, or the planned version is gone, it is done. If `lastModified` or `publishAt` is not the one agreed to, the content has changed since: ask, or stop if nobody is there. The same applies if `basedOn` of a planned version is not the `lastModified` of the public one. Before the time, only make the plan
   under 2, and end.
2. **Nothing else is waiting.** Compare the current output with the server, as the backend module describes under "Plan". If there are already differences, nobody has agreed to them: stop.
3. **Sync**, then set `status: published`, remove `publishAt`, and set the dates to the current time as with every publication, see `data-format.md` of the `create-page` skill. If the user has named another date to be shown, use that.
   A planned version replaces the public file instead: `status: published`, without `publishAt` and `basedOn`, `lastModified` and the date of its new entry in `changes` are the current time, all other dates stay. Then remove the file in `data/planned/`.
4. **Generate and check.** With errors, stop.
5. **Plan and deploy** with the `deploy` skill. The consent in advance counts for new files and for the pages that change because of this publication. If the plan contains a deletion or anything else, stop. If the module cannot upload, such as `manual`, tell the user which files to copy.
6. **Verify** that the content is reachable, **record**, and report.

If you stop after step 3 and nothing is online yet, bring the sources and the output back to the state before, so that the content stays planned. If only a part is online, say exactly what, and do not hide it.

**Too late:** if the time has passed and no agreed task is running, for example because the computer was off, name the content and ask whether to publish it now, at another time or not at all. The task that is made up for late may still publish, unless the user has set a limit such as "not after Friday".

## With a prepared state

Only if the backend module offers it and the user wants it. The module describes how the state gets to the server and how it is switched.

1. Make a copy of the website outside of it, without `history/`. In the copy, do what "When the time has come" says under 3 and 4, but with `publishAt` as the time of all dates. Check it with `check.mjs <copy> --at <publishAt>`, which checks as if it were that time.
2. Compare the output of the copy with the server and show what will change. The consent in advance covers exactly this state.
3. Hand it over as the module describes, verify that it is waiting there and is not public yet, and delete the copy.
4. The sources of the website stay as planned. Once the time has passed, check whether the content is online. If so, bring the sources up to date: `status`, all dates as in the prepared state, `publishAt` removed, or the public file replaced by the planned version. Generate, compare with the server, record, and clean up what
   the module says. If not, find out why and ask as under "Too late".

The prepared state is frozen. **Every other upload before that time makes it wrong:** it would bring back the state of the day it was prepared. So before each upload, look on the server for prepared states, take them back, and prepare them again afterwards from the new state, with the consent of the user.
The same applies to every change of the planned content.

## Show, move and cancel

- **Show:** list all content with `publishAt`, in `data/pages/` and `data/planned/`, the next one first, with title, time in the time zone of the website and way. Look whether the task or the prepared state really exists. If not, say so: the time alone does nothing.
- **Move or cancel:** first change or remove the task or the prepared state, verify that, and only then the field. A cancelled change means removing the file in `data/planned/`, the history keeps it. A new time or a changed text needs a new consent.
- **Publish now** or **remove** the content: do the same first, so that nothing acts later.
