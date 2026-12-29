# Sources

Part of the [data format](data-format.md).

```yaml
sources:
  - title: "CommonMark Spec"
    url: "https://spec.commonmark.org/0.31.2/"
    author: "John MacFarlane"
    year: 2024
    accessed: 2026-12-25T14:00:00+01:00
```

- Only `title` is required, and `url` or `publisher`, so that the source can be found. Leave out what is unknown.
- `title` is in the original language. `author` is one text, several names are separated by commas. `year` is the year of publication.
- `accessed` is the time at which the source was last opened and supported the statement. Set it only if this really happened.
- The order is that of the text or of importance. Every source appears once. The list is shown to readers.
