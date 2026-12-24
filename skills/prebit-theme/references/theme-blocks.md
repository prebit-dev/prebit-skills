<!-- Copied from https://admin.prebit.in/docs/editor-theme-blocks.md by scripts/sync-references.mjs. -->

# Theme blocks

*Reusable blocks you define once for the whole theme. Any section — or another block — can offer them, the merchant adds, reorders and nests them in the editor, and each one renders with its own template.*

> **Note:** A section's own `blocks` (slides, FAQ rows…) are unchanged and still defined in that section's `<schema>`; see [Sections & Schema](https://admin.prebit.in/code-editor-docs/sections). Theme blocks are for pieces you want in **many** sections: a button, a heading, a price, a "group" that holds other blocks.

## 1. Define a block

A theme block is a file `blocks/<key>.bit`, in the same format as a section: a `<template>`, an optional `<style>`, and a `<schema>` with its settings.

**blocks/button.bit**

```html
<template>
  <a class="button" href="{{ settings.url }}">{{ settings.label }}</a>
</template>

<style>
  .button { display: inline-block; padding: 0.75rem 1.5rem; background: var(--color-primary); color: #fff; }
</style>

<schema>
{
  "name": "Button",
  "schema": [
    { "type": "text", "id": "label", "label": "Label", "default": "Shop now" },
    { "type": "url",  "id": "url",   "label": "Link" }
  ]
}
</schema>
```

The key is the file name: lowercase letters, digits, `-` and `_`, up to 64 characters. It is what a placed block refers to (`theme:button`), so renaming a block file changes that.

## 2. Let a section accept them

In the section's schema, add an `@theme` entry to `blocks`. It stands for "any theme block"; `accepts` narrows it to the ones you list.

**sections/stack.bit**

```html
<template>
  <section class="stack">
    {{{ content_for_blocks }}}
  </section>
</template>

<schema>
{
  "schema": [],
  "blocks": [
    { "type": "@theme", "accepts": ["button", "heading", "group"] },
    { "type": "note", "name": "Note", "settings": [ { "type": "text", "id": "text", "label": "Text" } ] }
  ]
}
</schema>
```

Section-local types such as `note` sit alongside `@theme` in the same list and work exactly as before.

## 3. Render them

| Tag | Where | What it gives you |
| --- | --- | --- |
| `{{{ content_for_blocks }}}` | a section or a theme block | All the theme-block children, rendered, in order. Use triple braces: it is markup that is already rendered and escaped. |
| `{{{ theme_block }}}` | inside {{#blocks}} | That one item's rendered markup, when it is a theme block (empty for a section-local block). Use this to wrap each block yourself, or to mix section-local and theme blocks. |

```html
<ul>
  {{#blocks}}
    <li class="item">{{{ theme_block }}}</li>
  {{/blocks}}
</ul>
```

## What a block can see

| Variable | Value |
| --- | --- |
| `settings.*` | The block's own settings: the schema's defaults, overlaid with what the merchant set. Pickers (collection, product, …) and URL fields are resolved the way a section's are. |
| `block.id` | This placed block's id (also on its wrapper as data-block-id). |
| `block.type` | The block's key, e.g. button. |
| `store, products, collections, theme, assets…` | The same page context a section sees. |
| `content_for_blocks` | This block's own children, rendered, if its schema accepts blocks. |

A block does **not** see the section's `settings`: pass what it needs through its own settings. A block can use snippets (`{{> badge }}`) like any template.

### The wrapper and CSS

Every placed block is wrapped in `<div class="pb-block pb-block--button" data-block-id="…" data-block-type="button" style="display:contents">`.`display: contents` means the wrapper adds no box, so your block's own root element is the flex/grid child as you would expect; the wrapper only gives the visual editor something to select and gives your CSS a scope. A block's `<style>` is scoped to `.pb-block--<key>` automatically (and shipped once per block type, not once per placed block). A `<script>` in a block is literal markup and runs once per placed block, like a section's.

> **Warning:** Because of the wrapper, a CSS child combinator that expects the block's root to be a direct child of the section (`.stack > .button`) won't match; use a descendant selector.

## Nesting

A theme block whose schema also has an `@theme` entry can hold blocks. Its template places them with `{{{ content_for_blocks }}}`:

**blocks/group.bit**

```html
<template>
  <div class="group" style="display:flex; gap: {{ settings.gap }}px">
    {{{ content_for_blocks }}}
  </div>
</template>

<schema>
{
  "name": "Group",
  "schema": [ { "type": "number", "id": "gap", "label": "Gap (px)", "default": 16 } ],
  "blocks": [ { "type": "@theme", "accepts": ["button", "heading", "text"] } ]
}
</schema>
```

Blocks can be nested up to **4 levels** deep, and one section renders at most 500 blocks in all; anything beyond is dropped, not an error.

## Where placed blocks are stored

In the visual editor, a section that accepts theme blocks offers them in its **Add block** list (and inside a block that accepts children). Behind it, a placed block is data on the section instance, with the type `theme:<key>` and optional children:

**templates/home.json**

```json
[
  {
    "id": "s1", "type": "custom", "enabled": true,
    "settings": { "__sectionKey": "stack" },
    "blocks": [
      { "id": "g1", "type": "theme:group", "settings": { "gap": 24 },
        "blocks": [
          { "id": "b1", "type": "theme:button", "settings": { "label": "Shop now", "url": "/collections/all" } }
        ] }
    ]
  }
]
```

## Editing them

```text
blocks/
  button.bit          ← one theme block per file
  group.bit
```

In the dashboard's code editor, theme blocks are the `blocks/` folder in the file tree, next to `sections/`. Press **+** on the folder and type a name ("Product Title"): the file becomes `blocks/product-title.bit`, starts from a small working template, and opens. Block files get the same highlighting, problem checking, completion and go-to-definition as a section, and show up in **Ctrl P** and in search across files. The assistant can edit them too.

> **Note:** A block's file name is its key, and every placed copy refers to it as `theme:<key>`, so the key can't be renamed. The name shown in the visual editor's block picker is the one you typed when you created the block here (a block pushed from the CLI shows its key). Deleting a block leaves the places that use it empty (they are skipped when the page renders) until you remove them.

> **Tip:** With the [Prebit CLI](https://admin.prebit.in/code-editor-docs/cli), theme blocks are the `blocks/` folder of the pulled theme: `theme pull`, edit, `theme check`, `theme push`.

## What is checked

| Problem | Result |
| --- | --- |
| An error inside a block file (unknown function, missing snippet, bad schema) | An error, like one in a section: the theme doesn't build, and theme check fails. |
| A placed block whose theme block doesn't exist, isn't accepted by its holder, or is nested too deep | A warning. It is skipped when the page renders. |
| A block that fails while rendering | Replaced by an HTML comment; the rest of the page renders. |
| More than 100 blocks, or a file over 400 KB | Rejected by push (and flagged by theme check). |
| A block's markup or script that the publish scan rejects (javascript: URIs, scripts from origins that aren't allowed) | Blocks publishing, like the same content in a section. |
