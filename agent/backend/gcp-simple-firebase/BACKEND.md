# Backend module: gcp-simple-firebase

Brings the website to [Firebase Hosting](https://firebase.google.com/docs/hosting) in the Google Cloud: a worldwide CDN with HTTPS, without a server to maintain. The domain can stay with any provider.

**Tried out with a real website:** the plan Blaze, the REST API, `urlStyle` `directory`, two uploads, and three domains, one of which only redirects. In a preview: an upload with a removed page, and undo. **Not tried yet:** the plan Spark, the Firebase CLI, `urlStyle` `file`, undo at the live website, and
"Schedule". Say so if the user needs one of these. The open tests are in [TESTING.md](TESTING.md).

This module describes what has to be achieved. Which program is used is decided on the computer of the user, see "Tools".

## Requirements

| Name | Value |
| --- | --- |
| `urlStyle` | `directory` or `file` |
| `errorPage` | `404.html` |
| `images` | `output` |
| `serverFiles` | `no` |
| `domains` | `yes` |
| `schedule` | `yes` with the plan `blaze`. Otherwise `no` |

`baseUrl` must not contain a path. Redirects belong to the configuration that is uploaded with the files, so use the routing module [firebase](../../routing/firebase/ROUTING.md) with it.

## Setup

1. **Plan.** The user chooses it. Explain the difference in plain words, with the numbers from the [pricing page](https://firebase.google.com/pricing) looked up at this moment, because they change:

   | | Spark | Blaze |
   | --- | --- | --- |
   | Payment method | not needed | needed, the user stores it with Google |
   | Free of charge | storage and transfer up to a limit (on 2026-12-29: 10 GB of storage, and 360 MB a day or 10 GB a month of transfer, the pages of Google differ) | the same amount |
   | Above that | the website is **switched off** until the limit starts anew | it stays online, and every further GB costs money ($0.15 for transfer) |
   | Surprising costs | not possible | possible, for example if somebody loads files on purpose. **A budget alert only sends an email. It does not stop anything** |
   | Removed pages | answer with 404 | can answer with 410, "gone for good", through a small additional service |

   Spark is enough for most small websites, and is the suggestion if the user is unsure. Blaze is right if the website must never be switched off, or if 410 matters. The way back is possible. Never choose Blaze for the user, never link a
   billing account, and recommend a budget alert with a small amount, such as 5 $, before the first upload.

   A Google Cloud project that already has a billing account is on Blaze as soon as Firebase is added. For Spark, the user has to unlink the billing account first, or create a new project.
2. **Limits.** Tell the user before they decide: only the redirects 301 and 302 are possible. 308 becomes 301 and 307 becomes 302. For visitors who open a page, there is no difference, only forms could lose what was entered. See the
   overview in the routing module.
3. **Project.** The user creates it in the [Firebase console](https://console.firebase.google.com), accepts the terms and activates Hosting there. Google Analytics is not needed. The id of the project cannot be changed later. It is normally
   also the name of the first site, and so part of its address `<site>.web.app`.
4. **Tool and login,** see "Tools". The user logs in themselves, in the browser.
5. **Settings.** Enter them in `backendSettings` in `data/site.json`:

   | Name | Required | Meaning |
   | --- | --- | --- |
   | `project` | yes | Id of the Firebase project |
   | `site` | yes | Id of the Hosting site for `baseUrl`. The first one normally has the name of the project |
   | `plan` | yes | `spark` or `blaze`, as the user has chosen |
   | `storage` | yes | Directory on the computer for the record of the uploads. Ask for it, suggest `deploy/gcp-simple-firebase`. Not in a directory of the website that is generated, recorded or public |
   | `domains` | only with several | The site of every further domain, see "Several domains" |

6. **Look around.** If the site already has a release, show the user what is there. **An upload always replaces the complete content of a site.** If it is not from this website, stop and ask whether another site should be used.
7. **Domain.** When the website works at `<site>.web.app`, connect the domain in the console, under Hosting. It names the DNS records, and the user enters them at the provider of the domain. Explain this for their provider. On 2026-12-30, these were an `A` record and a `TXT` record for the
   domain, and a `CNAME` record for `www`. Point out:
   - Records of the old hosting for the same name have to go, also a redirect or a parking page of the provider. Email (`MX`, and `TXT` records such as SPF) and other names stay as they are.
   - If a website is already online at the domain, use the advanced setup, which creates the certificate first, so that there is no interruption.
   - The record that proves the ownership has to stay, otherwise the certificate is not renewed. It can take up to 24 hours until everything works. In the test, it took about two hours at most.
   - Add the variant with or without `www.` as well, as a redirect to `baseUrl`. The console offers that.
8. **Releases.** Every upload stays as a release and uses storage. Suggest keeping only the last 10, a setting of the site in the console.
9. **Privacy.** Google delivers the website and sees the IP addresses of visitors. Say that this probably belongs into the privacy notice of the website. Do not write legal texts yourself.

## Tools

The tool must be able to: log in as the user without a password in the chat or a file, upload a directory and a configuration to a named site, create a preview, and name the releases of a site.

| Available | Possible way |
| --- | --- |
| [Firebase CLI](https://firebase.google.com/docs/cli) | Deploys the prepared directory, see "Deploy". There is a version as a single file, and one for Node.js |
| `gcloud`, or another way to get a token of the user | The [REST API](https://firebase.google.com/docs/hosting/api-deploy) of Hosting, with the project in the header `x-goog-user-project`. A short script is enough: create a version with the rules, `populateFiles`, upload the missing files, finalize, release |

The login can expire, in some organizations every day. Check it before an upload starts.

Install nothing unasked. Do not create a key file of a service account: it would be a permanent password on the disk. Never ask for a token, and never show one.

## Deploy

### Prepare

Create a new, empty directory outside of the website, which contains exactly what goes online. It is a frozen copy: what the user confirms is what is uploaded, even if the website changes in the meantime.

- one directory per site: the contents of `www-public/`, and with several domains of `www-domains/<host>/`
- the configuration `firebase.json`: the directory of each site and the `redirects` and `rewrites` of the routing module. Nothing that changes addresses, such as `cleanUrls` or `trailingSlash`, and no rule that delivers a page for unknown
  addresses, because they would then no longer return 404

[scripts/prepare.mjs](scripts/prepare.mjs) does this and needs only Node.js 18 or newer:

```sh
node scripts/prepare.mjs <directory of the website> --out <new directory> --rules <file of the routing module> --online sites/<site>/versions/<id>
```

### Plan

Before, ask Firebase for the version of the newest release in the channel `live` of every site, such as with `GET sites/<site>/channels/live/releases?pageSize=1`, and name it in `--online`, once for every site. The record only knows the uploads of this website, not an undo or an upload
from elsewhere. Without this, the plan can be empty although something else is online.

Compare with the record of the last upload, `gcp-simple-firebase.json` in the directory of `storage`, and show for every site: project, site and address, the number and names of new, changed and **removed** files, and the rules that change. The script
prints this. Without a record, or if the newest release of the site is not the recorded one, say that everything on the site is replaced and that it is not known what is lost.

Offer a **preview**: a separate address with exactly this content, for example `firebase hosting:channel:deploy <name>`. It expires on its own. Everyone who knows the address can open it, so it is not for secrets. Say that this includes the address and email in a legal notice. Search engines are told not to index it.
With several domains, the language selection and the redirects lead to the real domains, so out of the preview, and to nothing while they are not connected. Tell the user before they look at it.

Then ask. One consent covers new, changed and removed files and the rules of all sites shown, because Firebase replaces everything at once. If the user does not want a file removed, it has to stay in the output.

### Upload

1. Deploy the prepared directory, only Hosting, for example `firebase deploy --only hosting` in this directory. Visitors get the new state at once, with files and rules together. With several domains, the order is: the domain that gets a language first.
2. Stop at an error and find out what is online. A site without a new release still shows the old state.
3. Record the upload only for the sites that worked: `node scripts/prepare.mjs <directory of the website> --out <directory> --record --version sites/<site>/versions/<id>`, with `--version` for every site and `--only <host>` for a single one. Then delete the prepared directory.

The record contains `project`, and for every site `time`, `version` (the id Firebase gave the uploaded version), `files` (path and SHA-256) and `rules`. It contains no secrets. If it is lost, nothing is broken, only the next plan cannot name differences.

## Several domains

Every further domain needs a site of its own in the same project, because a site shows the same at all its domains. Creating one is free, but its name can never be used again after deleting it. The settings are in `domains` in `backendSettings`:

```json
"domains": { "example.de": { "site": "example-german" }, "example.net": { "site": "example-net" } }
```

This applies to `website` and to `redirect`, see [domains.md](../../skills/create-page/references/domains.md). The site of a domain with `redirect` contains only rules and a small page that nobody sees. The redirect the console offers when connecting a
domain is not enough for this, unless the domain leads to the start page and nothing else.

## Schedule

Only for planned publications, see the [publish-later](../../skills/publish-later/SKILL.md) skill. Hosting itself has no function for it, but uploading and releasing are separate steps in the [REST API](https://firebase.google.com/docs/hosting/api-deploy). **Not proven yet:** say so, and try it out with a second site first.

**A task for Claude** uses the steps under "Deploy" and works with both plans. The login has to be still valid at that time.

**A job in the Google Cloud** releases a version that is already there. What has to be achieved:

- The prepared state is uploaded as a version and finalized, but not released. Mark it with a label, such as `nocms-publish-at`, so that it is found again. The documentation does not say how long it is kept, so do not prepare weeks ahead, and check again shortly before.
- A service of the Google Cloud calls "create a release" for this version at the time, with a service account that may only do this. No key file: the service gets its own short-lived token. The user agrees to every service that is activated, to the account and its rights, and to the costs,
  looked up at this moment.
- **It must happen only once.** Cloud Scheduler has no year in its times: a job that is left there releases the old version again a year later and takes back everything since. Prefer a service for single tasks, such as Cloud Tasks, if the time is within its limit. With a repeating one,
  remove the job right after the release, and tell the user at the time of planning that this is necessary. If nobody can make sure of it, use the task for Claude.
- The release replaces the complete website, whatever has happened in the meantime. So a waiting job has to be taken back before every other upload.

With several domains, every site that changes needs a version and a call of its own, so they do not switch at exactly the same moment.

Afterwards, or to take it back: remove the job and make sure that it is gone. After the release, record the upload as under "Deploy" once the sources are up to date.

## Verify

Browsers may keep the old state for up to an hour. Request with a tool, not in the browser:

- [ ] `baseUrl` is delivered over HTTPS with a valid certificate, `http://` and the other variant of `www.` redirect there. Before the domain is connected, check `<site>.web.app` and say what is still open
- [ ] The start page, one article, the CSS, one image, `robots.txt` and `sitemap.xml` are delivered with status 200 and match the local files
- [ ] An address without the slash at the end leads to the one with it (`urlStyle` `directory`), `.html` stays (`file`)
- [ ] An address that does not exist returns the status 404 with the error page
- [ ] The checks of the routing module
- [ ] `data/`, `config/`, `history/`, `deploy/` and `firebase.json` are not accessible

The website stays reachable at `<site>.web.app` as well. The canonical URL tells search engines which address counts.

## Undo

- **The state before an upload:** Firebase keeps earlier releases. Roll back in the console, or let the tool release the earlier version again, after consent. This includes the rules. The record then no longer fits, so say in the next plan that it is
  not reliable: `--online` finds this out. With the REST API, create a release with the name of the earlier version, and leave out `type`, otherwise it is refused. The sources do not change, so the next upload would bring the changes back.
- **An earlier state of the content:** restore it with the `history` skill, generate and deploy again.
