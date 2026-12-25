# Prebit skills

Skills that teach AI coding tools (Claude Code, Cursor, Codex and others) how to work with [Prebit](https://prebit.in) stores.

## Install

```bash
npx skills add prebit-dev/prebit-skills
```

Run it in your project folder. Add `-g` to install it for every project on this computer, or `--skill prebit-developer` to install only one of the two.

| Skill | What it helps with |
|---|---|
| [prebit-theme](skills/prebit-theme/SKILL.md) | Building and editing a store's theme: sections, blocks, pages, settings, the `prebit` command, and listing a theme for sale |
| [prebit-developer](skills/prebit-developer/SKILL.md) | Connecting a store to other software, building apps that merchants install, and custom storefronts in Next.js |

For a theme, sign in once and ask for what you want:

```bash
npm install -g @prebit/cli
prebit theme login
```

> Add a section to my home page that shows four products from a collection. Work on a draft.

For your own software, a token from Settings → API access is enough:

> Every night, set the stock in my store from this spreadsheet.

Using the ChatGPT or Claude app instead of a coding tool? Connect your store from the Prebit dashboard. No install is needed.

## Keeping it up to date

The files in `references/` are copies of the public docs. To refresh them:

```bash
node scripts/sync-references.mjs
```

## License

MIT
