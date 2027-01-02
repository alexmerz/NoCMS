# NoCMS for Codex

Use a Codex CLI with the plugin commands and a local checkout of this repository. Run the following in the repository root, on a branch containing `.agents/plugins/marketplace.json`. Keep that checkout available for marketplace updates.

```sh
codex plugin marketplace add .
codex plugin add nocms@nocms
codex plugin list --json -m nocms
```

Start a new session in the website directory. For the demo, open `example.com` and ask:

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

Run `python tools/test-codex.py` from the repository root with Python 3.10+, Node.js and the Codex CLI on PATH. It registers this checkout in a temporary CODEX_HOME, installs all three plugins, asks the Codex app server for enabled skills and checks the example with the installed checker. It does not start a model turn, connect external accounts or deploy the site.

## Roadmap

- [ ] **Generate Codex plugins automatically at release time.** Keep Codex-specific instructions in one place and insert them into packaged copies of the shared skills. Leave the original `SKILL.md` files unchanged. Estimated effort is medium. This adds a build step for maintainers.
