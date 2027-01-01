# Get the data

`fetch.mjs` reads the data through the interface of Bing (API), with a login that has only the right to read. This has to be set up once. It costs nothing and needs no project in a cloud. One login covers all websites of the user at Bing.

What Bing shows may have changed since this was written. Look it up if something is not where it is described, and explain the steps one by one.

## Before: the website at Bing

The website has to be added and verified in the [Bing Webmaster Tools](https://www.bing.com/webmasters). The user does this themselves, you explain it. Verifying with an entry at the provider of the domain changes nothing on the website. A file or a meta tag has to stay in the output for good: it belongs into the design, with the `nocms:render` skill.

An address with and without `www` counts as the same website there. Every other domain needs an entry of its own. A new website has no numbers for some weeks. Suggest submitting the address of the sitemap there.

## Set up the login

1. The user creates an **OAuth client** in the Bing Webmaster Tools, in the settings under API Access. They read and accept the terms of Bing themselves. The name is up to them. The **redirect URI** has to be an `https` address. Bing refuses `localhost`, so take the start page of their website, in the form that is not redirected any further.
2. The user runs the login in a terminal of their own. Give them the command with the full path of this skill and the redirect URI, character for character as they have entered it at Bing:

   ```text
   node "${CLAUDE_PLUGIN_ROOT}/skills/bing-webmaster-tools/scripts/access.mjs" login --redirect https://www.example.com/
   ```

3. It asks for the client ID and the client secret, and shows a link. After allowing the access, the user lands on their own website, with a code in the address. They copy this address into the terminal, within five minutes.

Before, check that the start page keeps what is behind the `?` in the address, and say that the code appears in the log of their web server. It is useless without the client secret and valid for five minutes only. If a script of a third party on the start page could read the address, take another page of the website.

- **Never run the login yourself,** and never ask for the client secret, the code or a token. If the user writes one into the chat, tell them to create a new one at Bing. Never read or show the files in `.nocms-bing-webmaster-tools` in their home directory: the login is stored there, outside of every website, and is renewed by itself.
- **Do not use the API key** Bing offers as the simpler way. It is not known to be limited to reading, counts for all websites of the user, and would be part of every address requested.
- **Withdraw the access:** the user deletes the OAuth client at Bing, and runs `access.mjs forget`.

## Fetch

```text
node "${CLAUDE_PLUGIN_ROOT}/skills/bing-webmaster-tools/scripts/fetch.mjs" --list
node "${CLAUDE_PLUGIN_ROOT}/skills/bing-webmaster-tools/scripts/fetch.mjs" --site <website> --out <file outside of the website>
```

The beginning of the file describes the options. Several websites need several files, which are then compared together. Bing counts queries and pages by the week, so do not fetch them again and again.

- **Period:** 28 days and the 28 days before are a good start. With few visitors, take 84. Bing decides how far back its data goes, the program says so.
- **Visits:** `compare.mjs … --inspect-list` prints the public pages Bing does not name. Give this list to `fetch.mjs` with `--inspect`, and compare again. Bing allows only few requests at a time. The program waits by itself, so this takes some seconds for each address, and longer with many. Begin with about 20 important ones.
- **The first time there are numbers,** compare the sums with what the user sees in the Bing Webmaster Tools for the same period. This module was built before real numbers were there. If they do not fit, say so and do not draw conclusions.

## Citations by Copilot

The Bing Webmaster Tools also show how often answers of an AI cite the website ("AI Performance"). There was no documented way to read this through the interface when this was written. If the user is interested, they can export it there and give you the file. Read it yourself, `compare.mjs` does not know it. A citation is not a visit.

## Privacy

This changes nothing for visitors of the website: Bing collects this data in its search, not on the website. So neither the consent tool nor, as a rule, the privacy policy has to change. That is not legal advice. If the user is unsure, they should ask someone who can give it.

The data is still confidential: it shows what the website lives on, and queries can contain names. Keep it outside of the website, do not put queries into reports, commits or texts that others can read, and offer to delete the files when you are done.
