# Output checklist: pure-static-html

## Source and result

- [ ] Every page with `status: published` has an HTML file at the right address in `www-public/`
- [ ] Every category and tag with published articles has an overview page listing exactly its articles, others
      have none
- [ ] Every author and reviewer of published articles has a page listing exactly their articles, others have none
- [ ] If the routing module has `pages` set to `yes`, every entry with `to` in `redirects.json` has a page forwarding to the right address, otherwise none has
- [ ] There is no file at the address of an entry with the status 410
- [ ] No unpublished page is in `www-public/`, the sitemap or a feed
- [ ] No HTML file without a source, except redirects
- [ ] Title, metadata and text match the source
- [ ] Visible dates include the time exactly if `showTime` is `true`. `datetime`, metadata, sitemap and feeds
      always contain date, time and offset
- [ ] Exactly what `changeInfo` allows is visible of `changes`, and `article:modified_time`, `dateModified` and `<lastmod>`
      are the date of the newest entry
- [ ] `lastModified` and `firstPublished` do not appear where they differ from the display dates
- [ ] Header, navigation and footer match `design/page.html` and `site.json`
- [ ] `www-public/style.css` is identical to `design/style.css`

## Pages

- [ ] `<html lang>` matches the language
- [ ] `canonical` is the value from the source, otherwise the URL of the page
- [ ] The `robots` meta tag matches `robotsIndex` and `robotsFollow`
- [ ] With a lead image, `og:image` is a full URL and the file exists in `www-public/media/`
- [ ] The sizes of the images follow [IMAGES.md](IMAGES.md) and the value of `images` in the backend module. With `output`, every file in
      `srcset` exists and has the given width, and no delivered image is wider than 1600 pixels. With `url`, the addresses match `imageUrl` and the original is in
      `www-public/media/`. Only the first image in the content has no `loading="lazy"`
- [ ] For every image, exactly the metadata that is set to visible is visible. The rest has the class
      `visually-hidden`
- [ ] The language selection on every page lists all languages. With only one language there is none
- [ ] It leads to the variant of the page if there is one, otherwise to the start page
- [ ] `hreflang` alternates are complete, include the page itself and are the same on all variants
- [ ] `www-public/index.html` is the start page of the primary language, with the same content, metadata and canonical as `<language>/index.html`. Only with `rootPage` `redirect`, it forwards there
- [ ] The URL of this start page is the one `rootPage` prescribes, the same in links, `canonical`, `og:url`, `hreflang`, breadcrumbs, structured data and sitemap
- [ ] All internal links, anchors, images and CSS files exist, including upper and lower case
- [ ] No internal link ends in `.md` or leads to a redirect. With `urlStyle` `directory`, none ends in
      `index.html`
- [ ] External links in the content have `target="_blank"` and `noopener` in their `rel` exactly if `externalLinksNewTab` is not `false`. No other
      link generated from the content has a `target`
- [ ] Articles, categories, tags and authors have a breadcrumb with the same entries as in the structured data
- [ ] The structured data is valid JSON, follows [STRUCTURED-DATA.md](STRUCTURED-DATA.md) and matches the source
- [ ] Every author in the byline links to their page and is in the structured data
- [ ] The list of sources matches `sources`. `searchIntent` and `recheckNote` are not in the output
- [ ] If the backend module names an `errorPage`, the file exists, has `noindex`, and none of its links is relative
- [ ] No placeholder `{{…}}` is left

## Blocks

- [ ] Every reference in the source is a block at the same place in the output, with the text in the language of the page
- [ ] No text from `useWhen`, from the instruction of a `generated` block or from `data/block-categories.json` is in the output
- [ ] Links marked with `{rel=…}` have these values in their `rel`

## Sitemap and feeds

- [ ] All are well-formed XML
- [ ] The sitemap contains exactly the published pages and overview pages of all languages, without redirects
      and those with `noindex` or a
      `canonical` of their own
- [ ] Each feed contains the latest articles of its language only, newest first, with a valid `pubDate`
- [ ] `robots.txt` names the right sitemap
