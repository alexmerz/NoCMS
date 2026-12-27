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

## Sections of a `BACKEND.md`

| Section | Content |
| --- | --- |
| Requirements | What the render module has to consider, see below. The only section it reads |
| Setup | What has to be configured once, and by whom |
| Deploy | How the files get there, and how it is found out beforehand what will change |
| Verify | Checks of the live website |
| Undo | How the previous state gets back online |

## Requirements

Every module states these values:

| Name | Values |
| --- | --- |
| `urlStyle` | Which values of `urlStyle` the server supports |
| `errorPage` | Path of a file the server delivers for unknown addresses, or `none` |
| `images` | Who creates the smaller versions of images, see below |
| `serverFiles` | Whether a part of a file that is not in the output, such as a configuration of the server, can be changed on the server. `yes`: the module does it. `user`: the user does it. `no`: not possible, also if the value is missing |

Redirects and statuses such as 410 are not the job of a backend module, but of the [routing modules](../routing/README.md), because the same server can offer several ways for them. Up to 0.3.1, backend
modules stated `redirects`. In a module of a website, the value `server` applies as long as `routing` is missing in `data/site.json`.

### Images

Some backends can resize and convert images better than the computer of the user, for example an image service that delivers a modern format to every
browser that supports it. The module therefore decides:

| `images` | Meaning | The render module |
| --- | --- | --- |
| `output` | The backend only delivers files | creates the sizes itself |
| `url` | The backend creates sizes on request, through the address of the image | puts the original into the output and the addresses of the sizes into the page |
| `server` | The backend optimizes every image on its own, without other addresses | puts the original into the output and uses it without sizes |

With `url`, the module also states:

| Name | Meaning |
| --- | --- |
| `imageUrl` | Pattern of the address with `{path}` (path of the original from the top level of the website, without a leading `/`) and `{width}` (pixels), e.g. `/resize/{width}/{path}`. It starts with `/` or is a full URL |
| `imageWidths` | Widths the service offers, or `any` |
| `imageTypes` | Extensions of the originals it accepts |
| `imageLimit` | Largest original in megabytes or pixels, or `none` |

Choose `url` or `server` only if it is certain that the service is available for this website, and tell the user about costs or quotas. The original must be
reachable for the service. If the service may be missing in some plans, the module names the alternative `output`.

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

[DEVELOP.md](DEVELOP.md) describes how a module is developed in a website and becomes part of the plugin.
