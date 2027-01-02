# NoCMS for Codex

NoCMS uses the same skills in Codex as in Claude Code. Its use in Codex is still Beta, see the [state of the features](../README.md#state-of-the-features). Where the texts say Claude, this also applies to Codex, unless they say otherwise.

You need a Codex CLI with the plugin commands. Install NoCMS directly from GitHub:

```sh
codex plugin marketplace add alexmerz/NoCMS
codex plugin add nocms@nocms
```

`codex plugin list -m nocms` shows what is installed.

To update, refresh the marketplace, install the plugin again and start a new session. Do the same for the optional plugins you use.

```sh
codex plugin marketplace upgrade nocms
codex plugin add nocms@nocms
```

## First try

Start a new session in the website directory. For the demo, clone this repository, open `example.com` and ask:

> Use nocms:check-page to check this website. Summarize the findings here without changing files or publishing anything.

With Node.js 18 or newer, the skill can run the packaged checker. It also lists checks that require judgement. No hosting credentials are needed for the local demo.

## Optional plugins

Install the core plugin first. Add only the integrations you need.

```sh
codex plugin add nocms-google-search-console@nocms
codex plugin add nocms-bing-webmaster-tools@nocms
```

Each module has its own installation directory. Connecting an account is a separate step. See [Google](google-search-console.md) and [Bing](bing-webmaster-tools.md) for access and privacy details.

## How it works

The [Codex marketplace](https://developers.openai.com/codex/plugins/build) points directly at the three existing plugin folders. Each has a Codex manifest and a Claude manifest. Both clients read the same skills, scripts, schemas and templates. Keep the two versions in each folder in sync when releasing. The core checker reads the Claude manifest for the shared website format version.

Each installed skill resolves paths relative to its own directory. The placeholder in shared instructions requires no shell environment variable. The review skill uses the existing reviewer instructions in an independent Codex subagent when available. A scheduled publication requires a client that supports a one-time task, permissions and access to the site at execution time. Installation schedules nothing and grants no deployment access.

## Test a checkout

To use a local checkout instead of GitHub, for example to try out your own changes, run `codex plugin marketplace add .` in the root of the repository. Keep the checkout as long as you use the plugin.

Run `python tools/test-codex.py` from the repository root with Python 3.10+, Node.js and the Codex CLI on PATH. It registers this checkout in a temporary CODEX_HOME, installs all three plugins, asks the Codex app server for enabled skills and checks the example with the installed checker. It does not start a model turn, connect external accounts or deploy the site.
