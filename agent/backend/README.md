# Backend modules

A backend module describes where the generated website lives and how it gets there. It knows nothing about the content or how it
was generated. The render modules know nothing about servers.

A website selects its module with `backend` in `data/site.json`. The value is the name of a module.

## Where modules are

Look for the module `<name>` in this order, and use the first one:

1. `config/backend/<name>/` in the website: its own module
2. `<name>/` in this directory: a module of the plugin

If neither exists, say so and ask. Never use another one without asking. If both exist, the one of the website applies. Name this in the report, because updates of the plugin
have no effect on it.

Modules of a website follow the same rules as those here, and the fixed rules of the plugin still apply to them. In particular, they cannot replace a confirmation. If a module contains scripts, read them
before running them for the first time or after a change, and do not run anything that does more than the module describes.

| Module | Meaning |
| --- | --- |
| [manual](manual/BACKEND.md) | Default. The user copies the files to any web server |
| [sftp](sftp/BACKEND.md) | Uploads the files to any hosting with SFTP |
| [gcp-simple-firebase](gcp-simple-firebase/BACKEND.md) | Uploads the files to Firebase Hosting in the Google Cloud |

## Rules for modules

- Describe above all **what** has to be achieved: the result, its limits, and what a tool must be able to do. Do not require a particular program on the computer of the user. When running, find out
  which tools are available there and which of them make sense, suggest one, and install nothing unasked. A module can name examples and bring a script as one possible way. Its rules apply to every tool.
  The same applies to what the user has to do, such as preparing a login: explain it when it is needed, for their real environment, instead of prescribing one way in the module or in the documentation.
- What the server or service must offer is different: a module may require it, and states it under "Requirements".
- When running, write nothing to `data/`, `design/` or `config/`. Files needed only by the server, such as its configuration, are created by the module
  during `Deploy`.
- If a module keeps files on the computer of the user, such as records or backups, it always asks for the place during the setup. `deploy/<module>/` in the directory of the website is only the suggestion, so that modules do not share a directory. It stores the answer in its
  settings, and points out if the files could get into a Git repository or online there.
- What the module has to remember, such as the list of files it has uploaded, is in `<module>.json` at this place. It contains no secrets, is never uploaded and is not recorded by
  the store module. If it is lost, nothing on the server may be overwritten or deleted without asking.
- Never delete files on the server that did not come from this website, and never without confirmation.
- Store no passwords, keys or tokens. Name the place where the user keeps them, such as an SSH configuration.
- Settings of the module that are not secret are in `backendSettings` in `data/site.json`. The module describes them.

The sections of a `BACKEND.md` and the values under "Requirements" are explained in [DEVELOP.md](DEVELOP.md). It also describes how a module is developed in a website and becomes part of the plugin.
