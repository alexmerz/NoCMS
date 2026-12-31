# Try out with a real project

This is still open after the first test on 2026-12-30 and 31 (Windows, plan Blaze, REST API with `gcloud`), for the backend module `gcp-simple-firebase` and the routing module [firebase](../../routing/firebase/ROUTING.md). The tests take place in a website with a Firebase project of its own, not in the repository of NoCMS. **What is learned there has to get back into the plugin,** see below.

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
| Costs of the service for 410, only Blaze | What does it cost after some weeks? |
| Status 410 with Spark | The address answers with 404, and Claude has said so before |
| Setup | Does Claude explain the plans, their limits and the restriction to 301 and 302 before the user decides? Are the present prices looked up? Is the order of the steps right, and is anything missing in the console? |
| Firebase CLI | Does it accept the prepared directory with `firebase.json`, `.firebaserc` and the targets as it is? |
| 307 and 308 | They arrive as 302 and 301, and the plan names them |
| `urlStyle` `file` | The addresses from the sitemap return 200 without a detour, unknown ones 404 with the error page |
| Upload with a removed page | The plan names exactly this file, and it is really gone. With `gone`, its address answers with 410 |
| Preview | Does the address expire on its own? |
| Undo | Are files **and** rules those of the earlier release? Does the next plan say that the record is not reliable? |
| Error during an upload | Does the old state stay online, and does the record not claim anything else? |
| Certificate | Is it renewed on its own? |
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
