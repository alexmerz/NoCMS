---
name: deploy
description: Brings the generated files of a NoCMS website to its web server or hosting service and checks the live website. Use it when the user wants to put the website online, upload or deploy it, choose or change the hosting, develop a backend module of their own for a server or service, or check whether the live website works, including HTTPS, redirects and the error page. It does not generate pages (render).
---

# Put the website online

`backend` in `data/site.json` names the backend module. Read `${CLAUDE_PLUGIN_ROOT}/backend/README.md` and then the `BACKEND.md` of the module: from
`config/backend/<backend>/` in the website if it exists there, otherwise from `${CLAUDE_PLUGIN_ROOT}/backend/<backend>/`. If `backend` is missing or there is no such module, list the
modules of both places and ask which one to use.

`status: published` only means that content is part of the output. It becomes public with this skill, or when the user copies the files.

## Steps

1. **Only on request.** Deploy only if the user asks for it in this task. Wishes like "publish the article" set the status. Then ask whether it should
   go online now, if the backend module can do that.
2. **Check first.** The output must match the sources, and `check-page` must find no errors. Otherwise name them and ask.
3. **Show what will change** on the server: new, changed and removed files and the target. Ask for confirmation, unless the user has already
   agreed to exactly this.
4. **Deploy** as the module describes. It says what has to be achieved. Check which tools are available on this computer and suitable, and install nothing unasked. Only the contents of `www-public/` leave the computer, never `data/`, `config/`, `history/` or `deploy/`.
5. **Verify** as the module describes.
6. **Report** what is online now, what could not be checked and what the user has to do.

## Change the backend

1. Read the section "Requirements" of both modules and explain what differs, for example redirects, `urlStyle`, or who creates the sizes of images.
2. After confirmation, sync with the store module as described in the `create-page` skill, do the setup of the new module and change `backend`.
3. Generate the whole website with the `render` skill if any requirement differs. Files the new backend does not need, such as image sizes, are removed from
   `www-public/`.
4. Check, record with the store module and report. This does not put anything online.

## Develop a backend

If no module fits the server or service of the user, or they want to try out one of their own, follow `${CLAUDE_PLUGIN_ROOT}/backend/DEVELOP.md`. The module is created in `config/backend/<name>/` of the
website. Never change the files of the plugin for it, unless the user is in the repository of the plugin and
wants to take over a proven module there. Writing a module puts nothing online: the steps above apply to every deployment, also for trying it out.

Never ask for passwords or keys in the chat, and never write them into the website. Use what the user has set up on their system.
Talk to the user in their language.
