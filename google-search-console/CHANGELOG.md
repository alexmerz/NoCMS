# Changelog of nocms-google-search-console

## 0.2.1

- The module can also be installed in Codex, together with `nocms` 0.22.0 or newer. What it does stays the same.

## 0.2.0

The module is now called `nocms-google-search-console`, before `nocms-search-console`, because other search engines have such tools as well. What it does stays the same.

- The skill is called `google-search-console`, before `search-console`.
- The settings are in `config/google-search-console.json`, before `config/search-console.json`. The skill renames an existing file when it is used the next time. Its content stays the same.

Whoever has the module installed runs this once, in the same place as before, and then starts a new chat:

```sh
claude plugin marketplace update nocms
claude plugin install nocms-google-search-console@nocms
```

If it was installed for a single project, `--scope project` or `--scope local` belongs to the second command.

## 0.1.0

First version. Needs `nocms` 0.18.0 or newer.

- Reads the performance and the state in the index from the Google Search Console, only with read access and without a key file, or uses files the user has exported
- Compares them with the articles, pages, redirects and unpublished content of the website, and names what stands out
- Suggests improvements, and makes those the user agrees to with the skills of `nocms`
- Remembers what was declined, and shows how changed pages do since then
