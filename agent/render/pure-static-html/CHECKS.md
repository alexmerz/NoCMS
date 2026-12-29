# Output checklist: pure-static-html

Several domains: the items apply to the directory of each domain, with its address and its primary language, see [domains.md](../../skills/create-page/references/domains.md).

## Source and result

- [ ] `output-pages`: Every page with `status: published` has an HTML file at the right address in `www-public/`
- [ ] `output-overviews`: Every category and tag with published articles has an overview page listing exactly its articles, others
      have none
- [ ] `output-authors`: Every author and reviewer of published articles has a page listing exactly their articles, others have none. With `authorPages` set to `false`, nobody has one
- [ ] `output-forwarding`: If the routing module has `pages` set to `yes`, every entry with `to` in `redirects.json` has a page forwarding to the right address, otherwise none has
- [ ] `output-gone`: There is no file at the address of an entry with the status 410
- [ ] `output-unpublished`: No unpublished page is in `www-public/`, the sitemap or a feed
- [ ] `output-orphans`: No HTML file without a source, except redirects
- [ ] `output-domains`: Every domain with `website` has its complete output in `www-domains/<host>/`, and there are no other directories in `www-domains/`
- [ ] `output-metadata`: Title and metadata match the source
- [ ] `output-text`: The text matches the source, in the same order
- [ ] `output-dates`: Visible dates include the time exactly if `showTime` is `true`. `datetime`, metadata, sitemap and feeds
      always contain date, time and offset
- [ ] `output-changes`: Exactly what `changeInfo` allows is visible of `changes`, and `article:modified_time`, `dateModified` and `<lastmod>`
      are the date of the newest entry
- [ ] `output-internal`: `lastModified` and `firstPublished` do not appear where they differ from the display dates. `searchIntent` and `recheckNote` are not in the output
- [ ] Header, navigation and footer match `design/page.html` and `site.json`
- [ ] `output-css`: `www-public/style.css` is identical to `design/style.css`

## Pages

- [ ] `output-lang`: `<html lang>` matches the language
- [ ] `output-canonical`: `canonical` is the value from the source, otherwise the URL of the page
- [ ] `output-robots`: The `robots` meta tag matches `robotsIndex` and `robotsFollow`
- [ ] `output-og-image`: With a lead image, `og:image` is a full URL and the file exists in `www-public/media/`
- [ ] `output-images`: The sizes of the images follow [IMAGES.md](IMAGES.md) and the value of `images` in the backend module. With `output`, every file in
      `srcset` exists and has the given width, and no delivered image is wider than 1600 pixels. With `url`, the addresses match `imageUrl` and the original is in
      `www-public/media/`. Only the first image in the content has no `loading="lazy"`
- [ ] For every image, exactly the metadata that is set to visible is visible. The rest has the class
      `visually-hidden`
- [ ] `output-languages`: The language selection on every page lists all languages. With only one language there is none. It leads to the variant of the page if there is one, otherwise to the start page
- [ ] `output-alternates`: `hreflang` alternates are complete, include the page itself and are the same on all variants
- [ ] `output-root`: `www-public/index.html` is the start page of the primary language, with the same content, metadata and canonical as `<language>/index.html`. Only with `rootPage` `redirect`, it forwards there
- [ ] `output-root-url`: The URL of this start page is the one `rootPage` prescribes, the same in links, `canonical`, `og:url`, `hreflang`, breadcrumbs, structured data and sitemap
- [ ] `output-links`: All internal links, anchors, images and CSS files exist, including upper and lower case
- [ ] `output-link-form`: No internal link ends in `.md` or leads to a redirect or to a domain that only redirects. With `urlStyle` `directory`, none ends in
      `index.html`
- [ ] `output-external`: External links in the content have `target="_blank"` and `noopener` in their `rel` exactly if `externalLinksNewTab` is not `false`. No other
      link generated from the content has a `target`
- [ ] `output-breadcrumb`: Articles, categories, tags and authors have a breadcrumb with the same entries as in the structured data
- [ ] `output-structured-data`: The structured data is valid JSON, follows [STRUCTURED-DATA.md](STRUCTURED-DATA.md) and matches the source
- [ ] `output-byline`: Every author in the byline links to their page and is in the structured data. With `authorPages` set to `false`, there is only the name
- [ ] `output-sources`: The list of sources matches `sources`
- [ ] `output-error-page`: If the backend module names an `errorPage`, the file exists, has `noindex`, and none of its links is relative
- [ ] `output-placeholders`: No placeholder `{{…}}` is left

## Blocks

- [ ] `output-blocks`: Every reference in the source is a block at the same place in the output, with the text in the language of the page
- [ ] `output-internal`: No text from `useWhen`, from the instruction of a `generated` block or from `data/block-categories.json` is in the output
- [ ] `output-rel`: Links marked with `{rel=…}` have these values in their `rel`

## Sitemap and feeds

- [ ] `output-xml`: All are well-formed XML
- [ ] `output-sitemap`: The sitemap contains exactly the published pages and overview pages of all languages of the domain, without redirects
      and those with `noindex` or a
      `canonical` of their own
- [ ] `output-feeds`: Each feed contains the latest articles of its language only, newest first, with a valid `pubDate`
- [ ] `output-robots-txt`: `robots.txt` names the right sitemap
