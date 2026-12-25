# Editors

Editors work on the website. Authors are named publicly as the writers of articles, see
[authors.md](../../create-page/references/authors.md). One person can be both.

## `config/editors.json`

Optional. The key is an id in the same characters as file names:

```json
{
  "maria": {
    "name": "Maria Example",
    "author": "maria-example",
    "responsibility": "Recipes, German version"
  }
}
```

| Field | Required | Meaning |
| --- | --- | --- |
| `name` | yes | Name as it appears in the history |
| `author` | no | Id from `data/authors/`, if the person also writes under their name |
| `responsibility` | no | What the person takes care of, in plain words |
| `active` | no | `false` if the person no longer works on the website. Default: `true` |

Nothing else belongs here: no email addresses, passwords or other personal details. The file is internal and never in the output. If the website is in a public repository, the
names can be read there. Say so before entering them, and enter other people only if they agree.

## Who is working

The store module records who asked for a change (`by`):

1. If the user says who they are, use that.
2. If exactly one editor is active, use that one.
3. If there are several, ask once per chat, at the latest before recording. With the store module `git`, use the editor whose name is the configured `user.name`, if there is one.
4. If it stays unclear, leave `by` out. Never guess.

Suggest the `author` of this editor for new articles, but ask if someone else could be meant. If a task is clearly the responsibility of someone else, mention it, but do it.

## No access control

The list grants and denies nothing. Whoever can change the files can change everything. Say so if the user expects permissions. Real permissions come from the storage, for example from a
Git server with protected branches, or from the hosting.

## Remove

Set `active: false`, so that the history stays understandable. If the name has to disappear, remove the entry and use "Remove for good" in the `history` skill.
