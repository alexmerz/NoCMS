# Content checklist

How texts are written, such as language, style, title and abstract, is checked with the `review-text` skill.

- [ ] Synchronized language variants say the same: no paragraph, figure or link is missing or different.
      Differences between variants that are not synchronized are intended and not reported
- [ ] Country versions: pages shown from the default version fit the country. Name prices, laws, contacts and offers that do not, and suggest a text or block of its own, or `notShownIn`
- [ ] The notes in `changes` are understandable for readers and fit the content
- [ ] Categories, tags and hashtags fit the article
- [ ] No placeholders such as "TODO", "Lorem ipsum" or capital letters from the templates
- [ ] Content whose `recheck` is due is named as a note, with the due date and `recheckNote`. Checking it is the job of the `recheck` skill
- [ ] When the whole website is checked: time references are still current ("this year", "soon", past events)
- [ ] Names, addresses, prices and opening hours are the same on all pages and in all languages
- [ ] Figures, quotes and claims that are not common knowledge have a source in `sources` or in the text, and the source supports them
- [ ] `alt`, `title` and `description` of images fit the image and do not just repeat each other
- [ ] The privacy policy names every service in `data/third-party.json`, as far as it is `done` there
- [ ] Images whose license requires a credit show it, or it is given elsewhere on the website
- [ ] Legal pages such as a privacy policy or legal notice exist and are linked. If they are missing,
      report a note. Which ones are required depends on the country and is up to the operator

## Internal links and search intent

The rules are described in [internal-links.md](../../create-page/references/internal-links.md). Report as notes:

- [ ] Every article is linked from the text of at least one other page. Name suitable places if not
- [ ] Places where a link to another page would help the reader, with the exact words and the target
- [ ] Links whose text does not say what is behind them, or that lead to a page that does not fit
- [ ] Every article has a `searchIntent`, and the text answers it early and completely
- [ ] No two articles in a language have the same or nearly the same `searchIntent`. Suggest merging them or telling them apart

## Reusable blocks

- [ ] Where `useWhen` of a block with `use: always` applies, the block is on the page. If it is missing, this is an error, unless the page lists it in
      `blocksDeclined`
- [ ] Blocks with `use: suggest` that would clearly help are named as a note, with a reason. Leave out those in `blocksDeclined`
- [ ] Generated content still fits the text of the page
- [ ] Passages repeated in several pages are named as a note, because they could become a block

## Authors and trust

Report these as notes, unless something is evidently false. Then it is an error.

- [ ] The profile explains why the author can write about these topics (`expertise`, `experience` or
      `credentials`), and it fits the categories of the articles
- [ ] Credentials have evidence (`url`), profiles lead to the same person
- [ ] Nothing looks invented or like a placeholder, and the texts of different authors are not interchangeable
- [ ] Articles on health, finances, safety or legal questions have a qualified author or a reviewer
- [ ] No reviewed article was changed substantially since `reviewedAt`
- [ ] The website says who runs it (`publisher` and `aboutPage`), and the page really answers this
