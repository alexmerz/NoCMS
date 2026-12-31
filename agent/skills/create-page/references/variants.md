# Language variants

The versions of the same content in several languages are its variants. Each variant is a file of its own
in the directory of its language. This works the same for articles and pages.
Blocks are connected by their name instead, see [block-format.md](../../blocks/references/block-format.md).

Two fields connect them. They are the same in all variants and missing if there is only one:

| Field | Meaning |
| --- | --- |
| `variantGroup` | The `id` of the first variant. Never changes, even if that variant is removed |
| `synchronized` | `true` or `false` |

- **`synchronized: true`:** The variants say the same. A change to one of them is also made in all others.
- **`synchronized: false`:** The variants are deliberately different, even if their content is the same. A
  change affects only the variant the user means.

There is at most one variant per language, and not every language needs one. Versions for countries, such as `de-at` next to `de-de`, are variants as well. Read
[country-versions.md](country-versions.md) for them: where they have no text, that of the default version is shown.

## Changing a variant

Look at `synchronized` before every change.

**Synchronized:** Any variant can be changed, there is no leading language. Carry the change over to all
other variants right away, without asking, as part of the same task:

| Property | In the other variants |
| --- | --- |
| Text, `title`, `abstract`, `seoTitle`, `seoDescription`, `searchIntent`, `recheckNote`, `hashtags`, custom fields with free text | Translate the change |
| `type`, `textType`, `authors`, `sources`, `recheck`, `recheckFrom`, `status`, `publishAt`, `version`, `displayPublished`, `changeInfo`, `robotsIndex`, `robotsFollow`, `primaryCategory`, `categories`, `tags`, `leadImage`, `leadImageShow`, images in the text with their `{show=…}`, `{rel=…}` of links, references to blocks, `blocksDeclined`, `embeds`, other custom fields | Same value |
| `changes` | Same entries with the same `date`, `type` and `version`, `note` translated |
| `lastModified` | Same value, set for all variants at once |
| `reviewedBy`, `reviewedAt` | Only if the user says that this variant was reviewed too, see [authors.md](authors.md). Otherwise unchanged, and mention it in the report |
| `id`, `firstPublished`, `canonical`, `slug`, file name | Belongs to each variant, stays as it is |

- Between country versions of a language, take over the change in the words of the country instead of translating it.
- Translate only what changed. Leave the other sentences of the other variants alone, because someone may
  have polished them.
- `slug` does not follow the title. Change it only if the user wants it, see [addresses.md](addresses.md).
- A `primaryCategory` changes the addresses of all variants. Follow the steps for changed addresses.
- Values and generated content of blocks are translated. References to blocks with `perLanguage: true`, and such blocks in `blocksDeclined`, belong to each
  variant and are not carried over. If a block does not exist in a language, ask.
- Links set or removed in one variant are set or removed in the others, see [internal-links.md](internal-links.md).
- Internal links lead to the variant of the target in the same language. If there is none, keep the link
  and mention it in the report.
- A correction that concerns only one language, such as a spelling mistake, needs no change elsewhere
  except `lastModified`.
- Every variant follows the rules for texts of its own language, such as the form of address, see [writing.md](../../editorial/references/writing.md).

If the variants already contradict each other before the change, for example because a file was edited by
hand, or `lastModified` differs, do not simply overwrite anything. Show the difference and ask which
variant is right.

**Not synchronized:** Change only the variant the user means. If it is unclear which one, ask. Mention in
the report that the other variants were not changed.

## Adding a variant

Do not translate content unasked. If the user wants another language:

1. Create the file in the directory of that language, with its own `id` and `slug`. The user's request
   decides about `synchronized`. If it says nothing, use `true` for a translation and name this in the
   report.
2. If it is the second variant, add both fields to the first one too.
3. If the group is synchronized, take over all properties from the table above, including `status`.

If the user has existing pages that belong together, connect them in the same way. If they should be
synchronized, follow the steps below, because their content may differ.

## Switching

**From synchronized to not synchronized:** Set `synchronized: false` in all variants. The content stays as it
is.

**From not synchronized to synchronized:**

1. Compare the variants and summarize for the user how they differ in content.
2. **Always ask which language variant is the source of truth**, unless the user has already named it for
   this switch. Never decide this yourself, not even by the latest change or the default language. Until the
   answer is there, change nothing.
3. Bring all other variants in line with that variant, according to the table above. What only they
   contained is lost. Say so when asking.
4. Set `synchronized: true` in all variants.

The source of truth matters only for this one step and is not stored. Afterwards, all variants are equal.

## Removing a variant

Ask whether only this variant or all of them should be removed. If only one variant is left, remove both
fields from it. The addresses of published variants need rules, see "Removing addresses" in [addresses.md](addresses.md). A variant in another language is not a replacement, unless the user wants it.
