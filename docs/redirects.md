# Redirects and removed pages

Other websites and search engines remember addresses. If one of yours changes or disappears, NoCMS stores what visitors should get instead.

| What happens | What NoCMS stores | You say, for example |
| --- | --- | --- |
| A page gets a new address | A redirect to the new address. This happens on its own | "Change the address of the article to 'baking-bread'." |
| A page is removed, and there is a replacement | A redirect to the replacement | "Remove the page, the new price list replaces it." |
| A page is removed without a replacement | That it is gone for good (status 410) | "Remove the article." |
| An address should lead somewhere else for a while | A temporary redirect | "Send visitors of the summer sale to our offers for now." |

Claude asks for a replacement when you remove a published page. If you only take a page offline for a while, nothing is stored.

## What your server can do

The rules are always stored in `data/redirects.json`. How they take effect depends on your server, and not every server can do everything. You choose the way separately from the upload:

| Module | Choose it if | Redirects | Gone for good (410) |
| --- | --- | --- | --- |
| `pages` (default) | You do not know what your server can do, or it offers nothing | By a small forwarding page | No, the server normally answers with 404 |
| `htaccess` | Your hosting uses Apache, as many shared hostings do | Yes | Yes |
| `firebase` | Your website is at Firebase Hosting | Yes, but only the kinds 301 and 302. Others are converted | With the plan Blaze and a small service, otherwise 404 |
| `manual` | Your provider lets you enter redirects yourself | Depends on the provider | Depends on the provider |

You do not have to decide this alone. Say: "What can my hosting do with redirects?" If you change the way later, all stored rules are still there.

`htaccess` changes only its own part of the file `.htaccess`. Everything else in it stays as it is. If you like, it also leads visitors to HTTPS and to the address with or without `www.`.

If there already is a `.htaccess`, for example from an earlier website, Claude offers to read it. You see which redirects can be taken over, which ones have to stay in the file because NoCMS cannot store them, and
what may no longer be needed. Nothing is taken over without your consent, and the old lines stay until you delete them. You can also ask for it later: "Which redirects are in my `.htaccess`?"

For redirects from one domain to another, see [Several domains](languages.md#several-domains). `htaccess` can do them if both domains lead to the same directory, `firebase` if every domain has a site of its own in the project. With `pages`, you set them up with the provider of the
domain.

If your provider offers something else, such as an API, say "Develop a routing module for my provider". The module then belongs to your website. How this works is described in
[routing modules](../agent/routing/README.md).

## What Claude tells you

Claude gives you an overview of what works and what does not during the setup, and again when you change the hosting. In addition, it says so with every change that is affected. If one overview is enough for you, say:
"Do not remind me about the redirects each time."

## Limits

- A rule applies to one address. Patterns such as "everything below `/old/`" are not possible yet.
- Addresses with parameters such as `/page.php?id=3`, and redirects to other websites, are not possible yet either.
- A rule takes effect only after the next upload.
