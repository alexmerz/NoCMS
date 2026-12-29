# Image sizes

Large images make pages slow. Smaller versions are therefore used automatically for JPEG, PNG and WebP images in the content. The original in `data/media/` is
never changed. SVG and animated images are copied as they are.

## Who creates them

`images` in the section "Requirements" of the backend module decides, because some backends do it better, see
[the requirements of backend modules](../../backend/DEVELOP.md):

| `images` | What to do |
| --- | --- |
| `output`, or not stated | Create the sizes as described under "Which sizes" and "Creating them" |
| `url` | Create no files. Copy the original and build the addresses from `imageUrl`, see "Sizes through the address" |
| `server` | Create no files. Copy the original and use it without `srcset` and `sizes` |

`loading`, `alt` and everything under "In the page" about it apply in all cases. For an original the backend does not accept (`imageTypes`, `imageLimit`), proceed as with
`output`.

## Sizes through the address

- Use the widths 480, 800, 1200 and 1600, as far as they are not wider than the original. If `imageWidths` is a list, use the closest widths it offers, each once.
- `srcset` contains the address for each width, smallest first. `src`, `og:image` and the structured data use the largest of them, `width` and `height` are its size
  in the proportions of the original. An original narrower than 480 pixels is used directly.
- An `imageUrl` starting with `/` is relative to the top level of the website: in the page put `{{root}}` before it, in metadata `baseUrl`.
- These images do not appear in a preview on the user's computer. Say so in the report the first time.

## Which sizes

Only for `images: output`:

- **Main file:** the original, if it is at most 1600 pixels wide. Otherwise a version 1600 pixels wide replaces it in the output, and the original is not
  delivered. `src`, `og:image` and the structured data refer to the main file, `width` and `height` are its size.
- **Smaller versions:** 480, 800 and 1200 pixels wide, as far as they are narrower than the main file. Leave out each one whose file is not smaller than
  that of the next larger version that is kept. This happens with simple drawings.

They have the same format and proportions as the original and are named `www-public/media/<name>-<width>.<extension>`, such as `photo-800.jpg`. Create
them only if they are missing or the original has changed. If the original is no longer used, remove its versions too.

## Creating them

Use the first tool that is available. Do not install anything unasked.

| Tool | Command |
| --- | --- |
| ImageMagick | `magick in.jpg -auto-orient -resize 800x -quality 82 out.jpg` |
| macOS | `sips --resampleWidth 800 in.jpg --out out.jpg` |
| Windows | `powershell -NoProfile -ExecutionPolicy RemoteSigned -File scripts/resize-image.ps1 -Source in.jpg -Target www-public/media` creates all sizes at once, including the rule about file sizes. JPEG and PNG only |

The script is in the directory of this module. Other tools such as `sharp` or Pillow are fine as well. Look at one result before using
it: proportions, orientation and colors must be right.

If no tool can be used, deliver the original, leave out `srcset`, and say in the report which images are larger than necessary and which tool would help.

## In the page

```html
<img src="…/photo.jpg" srcset="…/photo-480.jpg 480w, …/photo-800.jpg 800w, …/photo.jpg 1200w" sizes="(min-width: 44rem) 41.5rem, calc(100vw - 2.5rem)" alt="…" width="1200" height="800" loading="lazy">
```

- `srcset` lists all versions, smallest first, and the main file last. Without smaller versions, leave out `srcset` and `sizes`.
- `sizes` is the width of the text column. The value above fits the supplied `style.css`. If `design/style.css` uses another width, adapt it. For portraits in the
  section about the authors, it is `5rem`.
- The first image in the content gets no `loading`, because it is usually visible at once. All later ones, including portraits, get `loading="lazy"`.
- Images in templates, such as a logo, get neither of these. Their main file is used.
