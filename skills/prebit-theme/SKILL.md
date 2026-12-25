---
name: prebit-theme
description: Build and edit Prebit store themes. Use when the user wants to change a Prebit store's design, write or fix a section, theme block, snippet or page, work with .bit files, use the prebit CLI (prebit theme pull, check, push, dev), move an existing theme over from HTML and CSS, Shopify Liquid or React, or list a theme in Prebit's Theme marketplace (prebit theme sell). Covers the theme folder, the .bit format, settings, the storefront SDK, and how to work on a draft so shoppers never see unfinished work.
license: MIT
compatibility: Needs Node.js 20 or newer and the Prebit CLI (npm install -g @prebit/cli). Pushing needs a Prebit store the user can sign in to.
---

# Prebit themes

Prebit is an online store platform. A store's theme is a folder of files: sections written in `.bit`, JSON for pages and settings, and CSS, JS and images. The `prebit` command brings that folder to this computer and sends changes back.

`.bit` is Prebit's own format. It is not Liquid, Vue or JSX: no `{% %}`, no `v-if`, no `{expression}`. Templates are Handlebars, styles are plain CSS, scripts are plain JavaScript. **If you are not sure of the syntax, read the reference file below before you write it. Do not guess.**

## Work on a draft

Shoppers see the live theme. Change a draft unless the user clearly asked for a change to the live store.

1. **Get the theme.** In a new folder: `prebit theme list` shows the live theme and the drafts. If there is no suitable draft, `prebit theme duplicate --name "<what this is for>"` copies the live theme into a new draft and prints its id. Then `prebit theme pull --theme-id <id>`.
   In a folder that already has a theme: `prebit theme pull` first. It merges and keeps local edits.
2. **Read `AGENTS.md`** in that folder. The pull writes it, and it holds this store's own preferences.
3. **Edit the files.**
4. **Check:** `prebit theme check`. It works offline, uses the store's own rules, and exits 1 on errors. Fix every error.
5. **Push:** `prebit theme push`. Only changed files are sent. While working, `prebit theme dev` pushes every save and prints a preview link that reloads.
6. **Tell the user** what changed and how to see it: `prebit theme open`, or `prebit theme share` for a link anyone can open.

Publishing (`prebit theme publish <id>`) makes the draft live. Only do it when the user asks for it, and run the check first.

### Never

- Never run `prebit theme login`, and never ask for, read or print a token. If a command says the login is missing, expired or read-only, stop and ask the user to run `prebit theme login` themselves.
- Never add `--allow-live`, publish, or delete a theme or an asset unless the user asked for exactly that.
- Never edit `.prebit/` or `assets/manifest.json`. The CLI owns them.
- Never add `--submit` or `--confirm-rights` to `prebit theme sell` until the user has seen the listing, said the theme is theirs to share, and asked you to send it.
- Never invent reviews, prices, stock, delivery times, awards or countdowns. Use a clear placeholder such as `[X days]` and say it needs filling in.

## The folder

| Path | What it is |
|---|---|
| `sections/<key>.bit` | One section: template, style, script and schema in one file |
| `blocks/<key>.bit` | A theme block: a small reusable piece that sections can accept |
| `snippets/<name>.html` | A shared partial, used with `{{> name }}`. Shared `.css` and `.js` live here too |
| `templates/<page>.json` | The sections on a page, in order: `home`, `product`, `collection`, `cart`, and so on |
| `sections/header-group.json`, `footer-group.json` | The sections in the header and footer |
| `theme/theme.bit`, `theme.css`, `theme.js` | The page shell (must keep `{{{ content_for_layout }}}`), global CSS, global JS |
| `config/settings_schema.json`, `settings_data.json` | The theme's own settings, and their saved values |
| `config/theme.json` | Fonts, text styles, colour schemes, currency format |
| `config/sections.json` | Each section's display name and icon |
| `config/pages.json` | Which pages exist. Removing an entry deletes that page's layout |
| `locales/<code>.json` | Translations for `{{ t translations "key" }}` |
| `assets/<name>` | Images, fonts and other files, uploaded on push |

Some reference pages use the names from the online editor. On disk, `theme.global.js` is `theme/theme.js`, `settings.schema.json` is `config/settings_schema.json`, and `settings.json` is `config/settings_data.json`.

## A section

```html
<template>
  <div class="picks">
    <h2>{{ settings.heading }}</h2>
    <div class="grid">
      {{#collection.products}}
        <a class="card" href="{{ url }}">
          <Image src="{{ image }}" alt="{{ title }}" sizes="(min-width: 1024px) 25vw, 50vw" />
          <p>{{ title }}</p>
          <p>{{ formatCurrency price currencyCode }}</p>
        </a>
      {{/collection.products}}
    </div>
    {{^collection.products}}<p>Pick a collection in the sidebar.</p>{{/collection.products}}
  </div>
</template>

<style>
  .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; }
  @media (min-width: 1024px) { .grid { grid-template-columns: repeat(4, 1fr); } }
</style>

<schema>
{
  "schema": [
    { "type": "text", "id": "heading", "label": "Heading", "default": "Our picks" },
    { "type": "collection", "id": "collection", "label": "Collection" },
    { "type": "range", "id": "products_to_show", "label": "Products to show", "min": 2, "max": 20, "step": 1, "default": 8 }
  ],
  "blocks": []
}
</schema>
```

To put it on a page, add an entry to that page's file, for example `templates/home.json`. The file is a list, top of the page first:

```json
{ "id": "home_picks", "type": "custom", "enabled": true,
  "settings": { "__sectionKey": "picks", "heading": "New this week" }, "blocks": [] }
```

`__sectionKey` is the section's file name without `.bit`, and `id` must be new on that page. To hide a section for now, set `"enabled": false` instead of removing it.

## Move an existing theme over

The user's old theme can be in HTML and CSS, Shopify Liquid, React or anything else. Read https://docs.prebit.in/docs/convert-a-theme before you start: it maps each file and tag to its match here.

1. **Ask whose theme it is.** Code from Shopify's free themes (Dawn, Horizon and others) may only be used with Shopify, and a bought theme usually can't be published again. If the user doesn't have the right, stop, and offer to build a new design of their own instead.
2. Keep the old theme in a folder called `original` inside the theme folder. The CLI ignores it. Never change it.
3. Give the user a short plan first: which file becomes which section, and what has no match here.
4. Work in this order, one step at a time: colours and fonts, header and footer, home, product, collection, cart, search, the rest. Check, push and show the preview after each.
5. Every text, picture, link and colour a shop would change becomes a setting. Products and prices always come from the store.
6. CSS and JavaScript go in `theme/theme.css`, `theme/theme.js`, a section, or a `.css` or `.js` file in `snippets/`. Never in `assets/`: a theme that uses code files from there can't be listed.
7. At the end, delete the sections that came with the starting theme and aren't used, search for leftover `{%`, and run the check again.

## Sell a theme

`prebit theme sell` lists the theme this folder tracks in Prebit's Theme marketplace. You fill in the listing, the user checks it and decides whether it is sent. It needs CLI 0.5.0 or newer (`npm install -g @prebit/cli@latest`) and a login as the store's owner or an admin.

1. `prebit theme check`, fix every error, then `prebit theme push`. The store's copy is what gets reviewed.
2. `prebit theme sell` writes `listing.json`, the listing's form, and prints what each field takes.
3. Read the theme's files and open its preview (`prebit theme open --print`) before you describe it. Write only what is true of this theme.
4. Take 1 to 6 pictures of the preview at 1440 x 1080, the home page first, and one at 390 x 844 for the phone. Hide Prebit's preview bar first ("Hide bar" in its menu). Save them in the folder and name them in `listing.json`. If you can't open a browser, ask the user for them.
5. `prebit theme sell` again saves a draft and says what is missing. Sites the theme connects to appear under `connections`: explain each one from what the code does. Repeat until it says Ready.
6. Show the user the link it prints and what you wrote. Ask whether the theme is theirs to share, with everything in it, and whether to send it.
7. Only after a yes to both: `prebit theme sell --submit --confirm-rights`. `prebit theme sell --status` shows the reviewer's answer.

The price and payout details are set by the user in the dashboard (Theme marketplace → Selling).

## What usually goes wrong

- **Plain `<img>` for a store image.** Write `<Image src="{{ image }}" alt="{{ title }}" sizes="…" />`, with `sizes` matching the layout. It serves small files to phones. For the first image on the page add `loading="eager"`. Inside a `<script>` that builds HTML, use a plain `<img>`.
- **Assuming the script is scoped.** Styles are limited to the section automatically, scripts are not. Start from `document.currentScript.closest('[data-section]')` so two copies of the section don't affect each other, and wrap your code in a function so names don't clash.
- **Mixing up field names.** In a template a product has `title` and `image`. What `prebit.products.get()` returns in a script has `name` and `imageUrl`.
- **A wrong asset path.** Use `{{ asset_url assets "logo.svg" }}`. An uploaded asset can't be replaced: save the new version under a new name.
- **A comment with braces.** Use `{{!-- … --}}`. An HTML comment is still compiled, so `{{ }}` inside it can break the page.
- **`{{{ }}}` on ordinary text.** Three braces print raw HTML. Use them only for rich text settings, `content_for_blocks` and `content_for_layout`.
- **Fixed colours and sizes.** Use the theme's CSS variables, such as `var(--primary-color)` and `var(--radius)`, so a later change to the design reaches every section.
- **Editing code for something that is a setting.** Look in this order: `config/settings_data.json`, colour schemes in `config/theme.json`, the section's settings in `templates/*.json`, `theme/theme.css`, and the section's code last. A section's `.bit` file is shared by every place that uses it, so say so when you change one.
- **Renaming a setting's `id` or a block's file.** Saved values and placed blocks point to the old name and are lost.
- **Conflict markers.** After a pull, resolve every `<<<<<<<` block by editing the file, then pull again. A push is blocked until none are left.

## Reference

Read the one you need, not all of them.

| File | Read it before |
|---|---|
| [references/sections.md](references/sections.md) | writing a section or its settings: every setting type, pickers, blocks, where a section may be placed |
| [references/template-syntax.md](references/template-syntax.md) | writing any template: loops, conditions, every function, images |
| [references/context-variables.md](references/context-variables.md) | using store data: every field of product, collection, cart, customer and page |
| [references/theme-blocks.md](references/theme-blocks.md) | making a block that many sections can use |
| [references/snippets.md](references/snippets.md) | sharing markup, CSS or JS between sections |
| [references/theme-files.md](references/theme-files.md) | changing the page shell, header, footer or global CSS |
| [references/theme-variables.md](references/theme-variables.md) | adding or using theme settings and CSS variables |
| [references/assets.md](references/assets.md) | using images, fonts and other files |
| [references/sdk.md](references/sdk.md) | writing a script: cart, products, search, customer, events |
| [references/examples.md](references/examples.md) | starting from a working section |
| [references/store-design.md](references/store-design.md) | restyling a page or designing a new one |
| [references/cli-commands.md](references/cli-commands.md) | using a command or option not shown above |

These files are copies of the public docs. The newest version of each is at `https://admin.prebit.in/docs/index.md`, or from the terminal: `prebit docs --list`, then `prebit docs sections`.
