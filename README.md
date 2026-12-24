# Prebit skills

Skills that teach AI coding tools (Claude Code, Cursor, Codex and others) how to work with [Prebit](https://prebit.in) stores.

## Install

```bash
npx skills add prebit-dev/prebit-skills
```

Run it in your project folder. Add `-g` to install it for every project on this computer.

| Skill | What it helps with |
|---|---|
| [prebit-theme](skills/prebit-theme/SKILL.md) | Building and editing a store's theme: sections, blocks, pages, settings, and the `prebit` command |

Then sign in once and ask for what you want:

```bash
npm install -g @prebit/cli
prebit theme login
```

> Add a section to my home page that shows four products from a collection. Work on a draft.

Using the ChatGPT or Claude app instead of a coding tool? Connect your store from the Prebit dashboard. No install is needed.

## Keeping it up to date

The files in `references/` are copies of the public docs. To refresh them:

```bash
node scripts/sync-references.mjs
```

## License

MIT
