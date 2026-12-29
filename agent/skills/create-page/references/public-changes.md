# Changes shown to the public

Part of the [data format](data-format.md).

Every change is recorded internally by the store module. Whether visitors learn about it is an editorial
decision, and `changes` contains only what the user has decided to show:

| Change | Example | Entry |
| --- | --- | --- |
| Silent | Spelling, formatting, a better wording | none |
| `update` | A new section, newer figures | yes, if the user wants it |
| `correction` | A statement was wrong | recommended, because silent corrections cost trust |

```yaml
changes:
  - date: 2026-12-25T14:00:00+01:00
    type: correction
    version: "1.1"
    note: "The year of publication was wrong."
```

- Newest entry first. `date`, `type` and `note` are required.
- `date` is the time of the change, not before `displayPublished`. There are no entries for changes before
  the first publication.
- `note` says in one sentence, in the language of the page, what is different for the reader. A correction names what was wrong.
- `version` only if the user assigned a new one. It is then also the `version` of the page.
- Do not remove or rewrite entries unasked.

`changeInfo` determines what is visible: nothing (`none`), the date of the newest entry (`date`), date and number
of entries (`count`), or in addition all entries (`list`). The number counts the entries, never the internal changes. For search
engines and the sitemap, the date of the newest entry is the time of the last change, whatever `changeInfo` says.
