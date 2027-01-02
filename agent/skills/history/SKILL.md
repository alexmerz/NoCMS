---
name: history
description: Shows how the content of a NoCMS website has changed and brings earlier states back. Use it when the user asks what changed, when or why, wants to compare versions, undo a change, restore an older version or a removed page, article, image or design, wants to remove something from the history for good, or wants to change where the history is stored.
---

**In Codex**, resolve the `CLAUDE_PLUGIN_ROOT` placeholder in all instructions and commands to the absolute path of `../..` from this installed skill directory. Quote paths and keep the website as the working directory.

# History

`store` in `data/site.json` names the store module. Read `${CLAUDE_PLUGIN_ROOT}/store/README.md` and
`${CLAUDE_PLUGIN_ROOT}/store/<store>/STORE.md` first. They describe the operations used here. If `store` is missing or there is no such
module, list the modules and ask which one to use.

Talk to the user in their language. They do not need to know the module or its commands.

## Show changes

Use `List`. Name the time in the time zone of the website, the reason and the content by its title, newest first.
To compare two states, use `Read` for both and describe the difference in words. Quote changed sentences. Changing nothing
needs no record.

The history is internal. The list of changes shown to visitors is `changes` in the page. The two are independent of each other.

## Restore

Restoring never goes back in the history. The old state becomes a new change, so it can be undone as well.

1. **Find the state.** If it is not clear which one is meant, list those in question with their differences and ask.
2. **Sync** with the store module, so that the current state is not lost.
3. **Compare** the old state with the current one. If the user wants back only a part, such as one paragraph, change only
   this part.
4. **Write the source.** For a page or article, take from the old state the text and all properties except these,
   which stay as they are now:

   | Property | Reason |
   | --- | --- |
   | `id`, `variantGroup`, `synchronized` | Identity and connections |
   | `slug`, `primaryCategory`, file name | The address stays the same |
   | `status`, `publishAt`, `firstPublished`, `displayPublished` | Restoring is not publishing |
   | `recheck`, `recheckFrom`, `recheckNote` | The date for the next check does not depend on the restored text. Say if it should be earlier |
   | `changes`, `changeInfo`, `version` | What the public was told does not change afterwards |

   `lastModified` is the current time. If the user explicitly wants an old address or status back, follow
   the usual rules for changing them.
5. **Code:** if the old state contains HTML, CSS or JavaScript the present one does not, it needs a new confirmation, see `embedding.md` of the `create-page` skill.
   **Check what it refers to.** Categories, tags, authors, blocks, images, link targets and customized fields may have been
   removed or changed since. Name them and ask whether to restore them too, replace them or leave them out. Never
   bring back an old format: adapt the content to the current data format.
6. **Language variants.** If they are synchronized, bring all of them to the same state. If one has no state from
   that time, translate the restored one. If not, restore only the one the user means.
7. **Generate** with the `render` skill, then **check and record** as described in the `create-page` skill, with the kind `restore`. The reason names the
   time of the restored state.
8. **Report** what is different now and what was deliberately not restored. If the page is published, suggest
   an entry in `changes` if visitors should know about it.
   If an existing entry describes something that is gone now, keep it and suggest a new one that says so.

A **removed page or article** gets its old id back. It is `unpublished` until the user wants it published. If its address is in use
now, or redirected, ask what should apply. A rule with the status 410 for it is removed when it is published again.

For a **reusable block**, the same applies as for an article. Name the pages using it, because they all change, and generate them again.

For `design/`, `config/` and `data/site.json`, generate the whole website again. `store` and `formatVersion` always stay
as they are.

## Remove for good

Only if information must disappear, for example personal data. Normal removal is not enough then, because the history keeps
it. Remove it from the current content first with the `create-page` skill. Then list exactly which files and states are
concerned, say that they cannot be restored, and ask for confirmation. Then use `Purge`.

## Change the store module

Say what this is about: where earlier versions of the content are kept, not where the website is or how it gets online. Explain that the new module starts with the current state and that the old history stays readable where it is, but is not converted.
After confirmation, sync with the old module, change `store`, do the setup of the new one and record the change there. Never delete the old
history unasked.
