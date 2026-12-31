# Changelog of nocms-search-console

## 0.1.0

First version. Needs `nocms` 0.18.0 or newer.

- Reads the performance and the state in the index from the Google Search Console, only with read access and without a key file, or uses files the user has exported
- Compares them with the articles, pages, redirects and unpublished content of the website, and names what stands out
- Suggests improvements, and makes those the user agrees to with the skills of `nocms`
- Remembers what was declined, and shows how changed pages do since then
