---
name: deploy
description: Brings the generated files of a NoCMS website to its web server or hosting service and checks the live website. Use it when the user wants to put the website online, upload or deploy it, choose or change the hosting, develop a backend module of their own for a server or service, or check whether the live website works, including HTTPS, redirects, removed addresses and the error page. Also use it to choose how redirects and statuses such as 410 take effect on the server. It does not generate pages (render).
---

**In Codex**, resolve the `CLAUDE_PLUGIN_ROOT` placeholder in all instructions and commands to the absolute path of `../..` from this installed skill directory. Quote paths and keep the website as the working directory.

# Put the website online

`backend` in `data/site.json` names the backend module. Read `${CLAUDE_PLUGIN_ROOT}/backend/README.md` and then the `BACKEND.md` of the module: from
`config/backend/<backend>/` in the website if it exists there, otherwise from `${CLAUDE_PLUGIN_ROOT}/backend/<backend>/`. If `backend` is missing or there is no such module, list the
modules of both places and ask which one to use.

`routing` names the routing module, which makes the rules in `data/redirects.json` take effect. Read `${CLAUDE_PLUGIN_ROOT}/routing/README.md` and the `ROUTING.md` of the module, from
`config/routing/<routing>/` or `${CLAUDE_PLUGIN_ROOT}/routing/<routing>/` in the same way.

`status: published` only means that content is part of the output. It becomes public with this skill, or when the user copies the files.

If `data/site.json` has `domains`, read `${CLAUDE_PLUGIN_ROOT}/skills/create-page/references/domains.md` as well. Every domain with pages of its own is a target of its own, with its files from `www-domains/<host>/`.

## Steps

1. **Only on request.** Deploy only if the user asks for it in this task. Wishes like "publish the article" set the status. Then ask whether it should
   go online now, if the backend module can do that. A publication planned with the `publish-later` skill is a request too, for exactly what was agreed there.
2. **Check first.** The output must match the sources, and `check-page` must find no errors. Otherwise name them and ask. If content has `publishAt`, also in `data/planned/`, read the `publish-later` skill first: what is due but not finished in the sources would
   be taken offline again, and a prepared state on the server has to be renewed.
   If the check names something `open` in `data/third-party.json`, such as the privacy policy, name it and ask whether to go online anyway.
   **Nothing may be missing here that others have added.** Look under "Current" in the `STORE.md` of the store module, see `${CLAUDE_PLUGIN_ROOT}/store/README.md`. If something is missing, stop: an upload from an old state takes their pages offline again. This also applies if nobody is there to answer.
3. **Show what will change** on the server: new, changed and removed files, new, changed and removed rules for addresses, and the target. Ask for confirmation, unless the user has already
   agreed to exactly this.
4. **Deploy** as the module describes. It says what has to be achieved. Check which tools are available on this computer and suitable, and install nothing unasked. Only the contents of `www-public/` and `www-domains/` leave the computer, never `data/`, `config/`, `history/` or `deploy/`.
   Exceptions are the rules the routing module puts on the server or enters at a service. The order is always: new and changed files, then the rules, and last the deletion of old files. If the rules are not part of the
   same upload, delete in a step of its own afterwards.
5. **Verify** as both modules describe.
6. **Report** what is online now, what could not be checked and what the user has to do. A rule that should work but does not is an error. For rules the module cannot implement, see "Tell the user what works" in the README of the
   routing modules.

## Change the backend

1. Read the section "Requirements" of both modules and explain what differs, for example `urlStyle`, `serverFiles`, `domains`, or who creates the sizes of images.
2. After confirmation, sync with the store module as described in the `create-page` skill, do the setup of the new module and change `backend`.
3. Generate the whole website with the `render` skill if any requirement differs. Files the new backend does not need, such as image sizes, are removed from
   `www-public/`.
4. Check whether the routing module still fits, for example because it needs `serverFiles`. If not, suggest another one, see below.
5. Check, record with the store module and report, with the overview of the rules that take effect now. This does not put anything online.

## Change how redirects take effect

The user does not have to know the modules. Ask what their server or provider offers, or find it out, and explain the difference in what visitors and search engines notice.

1. Read the "Capabilities" of both modules and explain what changes. Every rule stays stored, whatever the new module can do.
2. After confirmation, sync with the store module, do the setup of the new module and change `routing` and `routingSettings`. If the
   module can read rules that already exist on the server, offer it.
3. If `pages` differs, generate with the `render` skill.
4. Check, record and report, with the overview.
5. The rules of the old module stay online until the next upload. Then apply the new ones first, verify them, and offer to remove the old ones as described under "Remove" of the old module.

If no module fits, for example because the provider offers an API, the user can have one of their own in `config/routing/<name>/`, see "A module of your own" in the README of the routing modules.

## Develop a backend

If no module fits the server or service of the user, or they want to try out one of their own, follow `${CLAUDE_PLUGIN_ROOT}/backend/DEVELOP.md`. The module is created in `config/backend/<name>/` of the
website. Never change the files of the plugin for it, unless the user is in the repository of the plugin and
wants to take over a proven module there. Writing a module puts nothing online: the steps above apply to every deployment, also for trying it out.

Never ask for passwords or keys in the chat, and never write them into the website. Use what the user has set up on their system.
Talk to the user in their language.
