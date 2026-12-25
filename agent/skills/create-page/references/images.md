# Images

Images are in `data/media/` and shared by all languages. Every image `image.svg` has a file
`image.svg.json` with its metadata:

| Field | Required | Meaning |
| --- | --- | --- |
| `alt` | yes | Alternative text per language: replaces the image for people who do not see it. Empty (`""`) only for pure decoration |
| `title` | no | Title of the image per language |
| `description` | no | Description per language: background or explanation, in addition to the image |
| `credit` | yes | Credit as one text for all languages, e.g. `Jane Doe, CC BY 4.0` |
| `license` | yes | License or kind of permission. Internal, for checks |
| `source` | no | Address of the source. Internal |
| `width`, `height` | yes | Size in pixels |

`alt`, `title` and `description` need a text for every language in which the image is used. If an image
contains text in one language, use a separate image for other languages.

Never guess the credit or license. If they are unknown, ask and leave the image out for now.

## Showing the metadata

For every use of an image, it is decided which of `title`, `description` and `credit` are visible. What is
not visible is still available to screen readers. `alt` is always there for them and never visible.

The most specific setting applies:

| Place | Setting | Without a setting |
| --- | --- | --- |
| In the text | `{show=…}` directly after the image | `imageInfo` in `data/site.json` |
| Lead image | `leadImageShow` of the page | `imageInfo` in `data/site.json` |
| In a template in `design/` | defined by the render module | nothing is visible, for example for a logo |

Possible values are `title`, `description` and `credit`, several of them separated by commas, or `all` or
`none`. `imageInfo` is a list, by default `["description", "credit"]`. An empty list means none.

```markdown
![](../../media/image.svg)
![](../../media/image.svg){show=title,credit}
![](../../media/image.svg){show=none}
```

```yaml
leadImage: photo.jpg
leadImageShow: [credit]
```

- When inserting an image, follow the user's wishes. If the user says nothing, leave the setting out and
  name in the report what is visible.
- Many licenses, such as CC BY, require a visible credit. If the credit would be hidden for such an image,
  point this out before doing it. The user may give the credit elsewhere, for example in a legal notice.
- For decoration (`alt` is empty), hidden metadata is left out completely.
