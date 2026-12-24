<!-- Copied from https://admin.prebit.in/docs/editor-cli-commands.md by scripts/sync-references.mjs. -->

# CLI command reference

*Every prebit theme command and its options. prebit help lists them in the terminal; prebit help theme push shows one command's options.*

> **Note:** New to the CLI? Start with [Prebit CLI: edit your theme locally](https://admin.prebit.in/code-editor-docs/cli). Put flags **after** positional arguments (`theme delete <id> --force`): the parser would otherwise read the next word as the flag's value.

## Flags every theme command understands

| Flag | What it does |
| --- | --- |
| `--path <dir>` | Run in that folder instead of the current one (pull creates it). |
| `--json` | On pull, push, check, list, stores: print exactly one JSON document on stdout; progress goes to stderr. Exit codes are unchanged. |
| `--store <name>` | Use that signed-in store (a pulled folder uses its own store by default). Also PREBIT_STORE. |
| `--environment <name>` | Use a named setup from .prebitrc.json (store, server, theme). |
| `--token <t>` | Use this token instead of a stored login. Also PREBIT_STORE_TOKEN. |
| `--base-url <url>` | Talk to another server (default https://admin.prebit.in). |
| `--help` | Show that command's options. |

## Sign in

| Command | What it does |
| --- | --- |
| `prebit theme login` | Signs you in with your browser. Opens a page with a code; check it matches your terminal, pick the stores, the access (full or read-only) and the expiry, and approve. |
| `prebit theme login --token <t>` | Pastes a store CLI token instead (for CI, or a machine with no browser). Also reads PREBIT_STORE_TOKEN. |
| `prebit theme login --no-browser` | Prints the address instead of opening it. |
| `prebit theme stores` | Lists the stores you're signed in to: role, access, expiry; * marks the default. Never prints tokens. |
| `prebit theme use <store>` | Makes a store the default for commands run outside a pulled folder. |
| `prebit theme logout [--store <name> \| --all]` | Forgets a stored login on this machine. It does not revoke the token (revoke in the store's Settings → CLI tokens). |

## Pull and push

### prebit theme pull

Brings the store's theme into the folder, merging with your local edits. In a new folder with neither `--theme-id` nor `--live`, it asks which theme. Also writes or refreshes `AGENTS.md` and `CLAUDE.md`.

| Option | What it does |
| --- | --- |
| `--theme-id <id>` | Pull a draft. Default: the theme this folder already tracks. |
| `--live` | Pull the live theme. |
| `--only <glob> / --ignore <glob>` | Sync only some files (repeatable, or comma-separated). Also reads .prebitignore. |
| `--nodelete` | Keep local files the store dropped. |
| `--force` | Overwrite local edits (copies go to .prebit/trash/). |
| `--no-assets` | Don't download binary assets. |
| `--no-agents` | Don't write or refresh AGENTS.md / CLAUDE.md. |

### prebit theme push

Sends your local changes (only what differs from the last pull). Assets in `assets/` are uploaded first.

| Option | What it does |
| --- | --- |
| `--only <glob> / --ignore <glob>` | Push only some files; excluded files count as unchanged and your edits to them stay pending. |
| `--nodelete` | Don't delete on the store what you deleted locally. |
| `--strict` | Run theme check first; refuse to push if it fails. |
| `--publish` | After pushing, make the draft live (asks first), and re-base the folder onto the live theme. |
| `--unpublished [--name <n>]` | Push to a new draft copy instead of the tracked theme. |
| `--allow-live` | Required to push to the live theme. |
| `--no-wait` | Don't wait for the live build to finish. |
| `--all-warnings` | Print warnings for every file, not just the ones you changed. |
| `--force` | Skip confirmations. |

A folder that tracks the **live** theme refuses to push without `--allow-live`. A push is rejected when the store changed since your last pull (run `pull`), while merge conflicts are unresolved, or if your login is for a different store than the folder came from.

> **Tip:** `--only` / `--ignore` use gitignore-style patterns (`*`, `**`, `?`, `[abc]`; `!pattern` re-includes in `.prebitignore`). A filtered pull records only what it synced, so pulling one file and pushing later never looks like you deleted the rest of the theme.

## Develop

| Command | What it does |
| --- | --- |
| `prebit theme dev [--open] [--name <n>] [--allow-live]` | Watches the folder and pushes every save; prints a preview link that reloads when the push lands. From a folder tracking the live theme it works in a development draft. |
| `prebit theme check [options]` | Lints the whole theme offline with the store's own rules. See below. |
| `prebit theme open [--live \| --theme-id <id>] [--editor] [--print]` | Opens the preview of the theme this folder tracks (or the live store); --editor opens the dashboard's code editor; --print only prints the address. |
| `prebit theme share [--name <n>]` | Pushes your changes to a new draft and prints a link anyone can open (valid 30 days). The live store isn't touched. |

### prebit theme check

| Option | What it does |
| --- | --- |
| `--fail-level error\|warning\|none` | What makes it exit 1. Default: error. |
| `--output text\|json\|sarif` | Report format. SARIF 2.1.0 is what GitHub code scanning and most CI dashboards read. |
| `--auto-correct` | Restores a deleted required file from the last pull, and repairs JSON that fails only because of comments, trailing commas or a byte-order mark. It never changes .bit warnings. |

Settings live in `.prebit-check.json`; see [Sign-in, CI and AI agents](https://admin.prebit.in/code-editor-docs/cli/ci-and-agents).

## Themes (drafts)

| Command | What it does |
| --- | --- |
| `prebit theme list [--json]` | Lists the live theme and every draft; * marks the one this folder tracks. |
| `prebit theme duplicate [--theme-id <id>] [--name <n>]` | Copies the live theme (or a draft) into a new draft and prints its id. |
| `prebit theme rename <id> <new name>` | Renames a draft. |
| `prebit theme delete <id> [--force]` | Deletes a draft (admin role). Asks first. |
| `prebit theme publish <id> [--force]` | Makes a draft the live theme (admin role). Same checks as the dashboard; the old live theme is saved as a draft. |
| `prebit theme assets delete <name> [--force]` | Deletes an uploaded asset from the store (admin role). Push never deletes assets. |

## Help and docs

| Command | What it does |
| --- | --- |
| `prebit help [command]` | Every command, or one command's options. Running prebit with no arguments does the same. |
| `prebit docs [topic] [--list] [--open]` | Prints a documentation page as Markdown (prebit docs sections), lists the topics, or opens the docs in your browser. |
| `prebit --version` | Prints the version (also -v, version). |

```bash
prebit docs                 # where the docs live
prebit docs --list          # every topic
prebit docs sections        # one page, as Markdown, to your terminal
```

## Other commands

The CLI also has commands for building apps for the App Platform: `prebit create`, `login`, `dev`, `build`, `publish`, `validate`, `logout`, `whoami`, `webhook listen`, and `theme submit --theme <slug>` to submit a theme to the Theme Store. They use a separate developer login (`prebit login`); signing in or out of a store never touches it.
