# Output checklist: astro

The output has to pass the [checklist of pure-static-html](../pure-static-html/CHECKS.md), with these differences:

- Header, navigation and footer match `design/src/` and `site.json`, not `design/page.html`.
- There is no `style.css`. CSS and JavaScript are in the pages or in `www-public/assets/`.
- Forwarding pages come from `design/src/templates/redirect.astro`.

In addition:

- [ ] `npm run build` in `design/` ends without a problem, and a second run changes no file
- [ ] It names no files without a source, or the user knows them
- [ ] `astro-core`: `design/nocms/` is identical to `assets/design/nocms/` in the version `pluginVersion` names
- [ ] `astro-settings`: `design/nocms.json` matches the requirements of the backend and routing module
- [ ] Every layout contains `Head`
- [ ] `astro-pages`: `design/src/pages/` does not exist
- [ ] Links and visible texts in `design/src/` come from `page`, not written by hand
- [ ] `design/node_modules/` is not recorded by the store module
- [ ] Without JavaScript, all content and links can be used
