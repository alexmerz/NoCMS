# Try out with a real project

Open tests of the backend module `gcp-simple-firebase` and the routing module [firebase](../../routing/firebase/ROUTING.md). They take place in a website with a Firebase project of its own, not in the repository of NoCMS. **What is learned there has to get back into the plugin,** see below.

Read this file only for that purpose. It is not needed to upload a website. Delete it when everything is settled.

## Before

- A website that may break, best with two languages, some images and several redirects, and a Firebase project without anything else in it. For the domains, one that is not in use elsewhere.
- Plugin 0.9.0 or newer. The state before a release can be used with `claude --plugin-dir <repository of NoCMS>/agent`.
- Begin with the plan Spark. Blaze costs money above the free amount, so the user decides on it, stores the payment method and creates the budget alert.
- Every upload and everything created in the project needs the confirmation of the user as usual.

## What to test

The checks under "Verify" of both modules apply to every upload. In addition:

| Test | What has to be found out |
| --- | --- |
| **Status 410**, only Blaze | Does Hosting pass on the status 410 of the service, with the page and `Cache-Control`? This is not documented. Compare with the answer of the service itself. It decides whether [GONE.md](../../routing/firebase/GONE.md) stays |
| The service, only Blaze | Does the suggested image of Caddy start with these arguments and answer every path? What does it cost after some days? |
| Status 410 with Spark | The address answers with 404, and Claude has said so before |
| Setup | Does Claude explain the plans, their limits and the restriction to 301 and 302 before the user decides? Are the present prices looked up? Is the order of the steps right, and is anything missing in the console? |
| Tool and login | Which one was used, on which system? Does the Firebase CLI accept the prepared directory with `firebase.json`, `.firebaserc` and the targets as it is? Are `prepared.json` and the configuration not online? |
| Rules | Do the expressions in `regex` fit exactly the address, with and without the slash at the end and with `index.html`? Does `:1` contain the rest of the address? What happens to parameters such as `?a=1`? Does a redirect win over a file at the same address? |
| 307 and 308 | They arrive as 302 and 301, and the plan names them |
| `urlStyle` | `directory` and `file`: the addresses from the sitemap return 200 without a detour, unknown ones 404 with the error page |
| Second upload | Without changes, the plan is empty. With a changed, a new and a removed page, it names exactly these. The removed file is really gone |
| Preview | Does it show files and rules, and does the address expire? Does it contain the status 410? |
| Undo | Are files **and** rules those of the earlier release? Does the next plan say that the record is not reliable? |
| Error during an upload | Does the old state stay online, and does the record not claim anything else? |
| Domain | Which DNS records does the console ask for? How long did the certificate take? Do `http://` and the variant with or without `www.` lead to `baseUrl` with the path? |
| Several domains | One site per domain in one project. A domain that only redirects, and a language at a domain of its own. Does a deeper address lead to the right page? |
| Costs and limits | Does the console show what BACKEND.md says about storage and transfer? Which limit of transfer applies, per day or per month? |

Switching off above the limit of Spark is not tested on purpose. Say that it only follows the documentation.

## Record the results

Write them to `config/backend/gcp-simple-firebase/NOTES.md` in the website while testing, with the sections from [DEVELOP.md](../DEVELOP.md). For every row above: worked, did not work, or not tried, with date, system, plan and versions of the tools. For errors, also what was
requested, what was expected and what came back. No secrets, project ids, domains or user names.

If something in a module has to change:

1. Copy the module to `config/backend/gcp-simple-firebase/`, or `config/routing/firebase/`, and correct it there. This copy then applies instead of the one in the plugin. Links in it to other files of the plugin do not work, ignore that. Never change the installed plugin: an update overwrites it.
2. Try the correction out, and note what was changed and why.
3. If something else in the plugin is wrong, such as a skill or the check program, write it under "Wishes for the plugin".

## Back into the plugin

The work is finished only when the results are in the repository of NoCMS, also if everything worked. At the end, tell the user so and give them this sentence for a chat there: "Take over the results of the test of `gcp-simple-firebase` from `<directory of the website>`."

There, follow "Into the plugin" in [DEVELOP.md](../DEVELOP.md), for both modules. In addition:

- [ ] Take over the corrections by comparing both versions, because the plugin may have changed in the meantime
- [ ] Correct what turned out to be wrong in both modules, `GONE.md`, `docs/going-online.md`, `docs/redirects.md` and the tables in the READMEs. If the status 410 is not passed on, remove `GONE.md`, `gone` in the script and what the documents say about it
- [ ] Remove "Not proven yet" from both modules, and the same note from `docs/going-online.md`, only for what has worked, and bring the table "State of the features" in `README.md` up to date. Name what was not tried
- [ ] Delete this file, or leave only the open tests, and remove the links to it
- [ ] A new version with a section in the changelog. "Websites" says whether existing websites have to upload again, and that the local copies can be removed
