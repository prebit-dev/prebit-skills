<!-- Copied from https://admin.prebit.in/docs/editor-sections.md by scripts/sync-references.mjs. -->

# Sections & Schema

*A section is a self-contained unit of your store layout — one .bit file with its own HTML, CSS, JavaScript, and a settings schema that wires it to the visual sidebar. This page explains how to build one end-to-end.*

## Creating a section

Click the `+` icon next to `sections/` in the file tree and type the filename directly, with its extension — e.g. `hero-banner.bit`. Press Enter. It opens empty: no template, no style, no script, no schema.

## The `.bit` file format

Every section is a single `.bit` file — one Monaco buffer, not separate HTML/CSS/JS files or tabs. Only `<style>` and `<schema>` are truly special blocks; `<template>` is an optional wrapper (whatever isn't style/schema IS the template), and a `<script>` tag is just literal markup — any number of them, anywhere, run exactly as written, in document order, like a plain HTML page.

| Block | What it contains |
| --- | --- |
| <template> | Handlebars HTML — rendered into a <section id="section-{key}"> wrapper. Use {{ settings.myField }} for schema values. |
| <style> | CSS, automatically scoped to #section-{key} at render time — see "CSS scoping" below. |
| <script> | Vanilla JS — literal markup, not extracted or wrapped. Runs exactly where it's written, in document order. |
| <schema> | JSON object with a "schema" array (section settings) and a "blocks" array (repeatable sub-items). |

> **Note:** Saving sends the entire raw `.bit` text as part of the one atomic `POST /api/store/theme-editor/save` request (see File Structure > How saving works) — there's nothing to keep in sync between blocks because there's only one underlying string.

## CSS scoping

Unlike a plain stylesheet, a section's `<style>` block is **automatically scoped** — every selector is prefixed with `#section-<key>` before it's injected, so it can never bleed onto sibling sections or page chrome. Write normal selectors; the scoping happens for you.

```css
/* You write: */
.hero h1 { font-size: 2.5rem; }
:root { --hero-gap: 1rem; }

/* The renderer emits (for a section with key "cs_a1b2"): */
#section-cs_a1b2 .hero h1 { font-size: 2.5rem; }
#section-cs_a1b2 { --hero-gap: 1rem; }
```

> **Note:** `@keyframes`/`@font-face`/`@page`/`@property` bodies are left verbatim (animation/font names are global by nature). `@media`/`@supports`/`@container`/`@layer` are scoped recursively — selectors inside them get the same `#section-<key>` prefix.

## Section JS

A `<script>` tag in a section is literal markup — it runs exactly where it's written, in document order, exactly like a normal HTML page or a pasted vendor snippet. There's no wrapper and nothing pre-defined for you.

```javascript
// To scope a query to THIS section's own container (so you never
// accidentally match another instance of the same section elsewhere
// on the page), use document.currentScript:
var section = document.currentScript.closest('[data-section]');
section.querySelector('.hero-btn').addEventListener('click', () => { … });
```

That one line is opt-in — use it when you need section-scoped queries; for a one-off script that only touches its own immediate markup, plain `document.querySelector()` is fine too.

> **Note:** Since there's no wrapper, top-level `var`/`let` declarations in one section's script are NOT isolated from another section's script on the same page (both run in global scope) — name things specifically, or wrap your own code in an IIFE if you want the same isolation the old auto-wrapping used to give you for free.

---

## The Schema block

The `<schema>` block is a JSON object with two keys:

```json
{
  "schema": [
    { "type": "text",  "id": "heading", "label": "Heading", "default": "Hello" },
    { "type": "color", "id": "bgColor", "label": "Background", "default": "#f3f4f6" }
  ],
  "blocks": []
}
```

`schema` defines settings for the section as a whole. `blocks` defines the schema for repeatable sub-items (slides, FAQ rows, team members…).

### Visual vs JSON mode

The title bar shows a **Schema Builder / Edit .bit** toggle whenever a section is open. In Schema Builder mode, a drag-and-drop field editor lets you add, reorder, and configure fields without touching JSON — it edits the same `<schema>` block under the hood.

> **Tip:** Use the visual builder to scaffold the schema, then switch to `.bit` mode if you need fine-grained control over options arrays or default values.

## Schema field types

| type | Renders as | Extra properties |
| --- | --- | --- |
| `text` | Single-line text input | default, placeholder |
| `textarea` | Multiline text area | default, placeholder |
| `richtext` | Rich text editor (bold, links, lists…) | default (HTML), placeholder |
| `url` | URL input | default, placeholder |
| `checkbox` | On/off toggle | default (boolean) |
| `select` | Dropdown | options: [{value, label}], default |
| `range` | Slider | min, max, step, unit, default |
| `color` | Color picker + hex input | default (#rrggbb) |
| `color_scheme` | Dropdown of the store's named color schemes | default (scheme key) |
| `image_picker` | Image upload / URL | info |
| `video` | Video URL | info |
| `font_picker` | Google Fonts picker | default (family name) |
| `product` | Single product picker |  |
| `collection` | Single collection picker |  |
| `product_list` | Multi-product picker |  |
| `collection_list` | Multi-collection picker |  |
| `metaobject` | Single metaobject-entry picker | metaobjectType |
| `metaobject_list` | Multi metaobject-entry picker | metaobjectType |
| `menu` | Single menu picker |  |
| `menu_list` | Multi-menu picker |  |
| `number` | Number input | min, max, step, unit, default (all optional) |
| `radio` | Radio buttons | options: [{value, label}], default |
| `text_alignment` | Left / center / right buttons | default |
| `video_url` | YouTube / Vimeo link | accept: ["youtube", "vimeo"], default |
| `color_background` | Colour or two-stop gradient | default (any CSS background) |
| `header` | Section title in the panel (no value) | label is the text |
| `paragraph` | Help text in the panel (no value) | label is the text |

> **Note:** `color_scheme` only actually *applies* a scheme (the `--scheme-*` CSS variables a theme's `theme/settings.schema.json` color schemes set) when the field's `id` is exactly `colorScheme` — a fixed-name convention, not a dynamic lookup. Name it anything else and it still saves a scheme key, it just won't style the section.

### Help text, conditional settings, and reset

Any field that holds a value can carry `info` — a line of help text shown under it. The panel also shows a **Reset** link next to any setting that has a `default` and has been changed from it.

Add `visible_if` to show a setting only when another setting matches. Use `equals`, `not_equals` or `in`; leave the comparison out to mean “is on / has a value”. Pass an array of conditions when *all* of them must hold. A setting whose controlling setting is itself hidden stays hidden.

```json
{
  "schema": [
    { "type": "header",   "id": "h_layout", "label": "Layout" },
    { "type": "select",   "id": "layout",   "label": "Layout", "default": "grid",
      "options": [{ "value": "grid", "label": "Grid" }, { "value": "list", "label": "List" }] },
    { "type": "number",   "id": "columns",  "label": "Columns", "min": 2, "max": 6, "default": 3,
      "info": "Only used by the grid layout",
      "visible_if": { "setting": "layout", "equals": "grid" } },
    { "type": "checkbox", "id": "show_cta", "label": "Show button", "default": true },
    { "type": "text",     "id": "cta_text", "label": "Button text",
      "visible_if": { "setting": "show_cta" } }
  ],
  "blocks": []
}
```

> **Tip:** In `theme/settings.schema.json`, each `header` field starts a new collapsible group in the Theme settings panel.

### Schema field examples

```json
{
  "schema": [
    { "type": "text",        "id": "heading",    "label": "Section heading",    "default": "Featured Products" },
    { "type": "color",       "id": "bg",         "label": "Background color",   "default": "#ffffff" },
    { "type": "range",       "id": "columns",    "label": "Columns",            "default": 3, "min": 2, "max": 5, "step": 1 },
    { "type": "select",      "id": "layout",     "label": "Layout",
      "options": [
        { "value": "grid", "label": "Grid" },
        { "value": "list", "label": "List" }
      ],
      "default": "grid"
    },
    { "type": "checkbox",    "id": "showVendor", "label": "Show vendor name",   "default": true },
    { "type": "image_picker","id": "heroImage",  "label": "Hero image"                          },
    { "type": "font_picker", "id": "titleFont",  "label": "Title font",         "default": "Inter" },
    { "type": "collection",  "id": "collection", "label": "Featured Collection"                 },
    { "type": "product",     "id": "hero_product","label": "Hero product"                       },
    { "type": "product_list","id": "picks",      "label": "Hand-picked products"                }
  ],
  "blocks": []
}
```

---

## Collection & Product pickers

The `collection`, `product`, `product_list`, and `collection_list` field types are how you let the store owner choose *which* collection(s) or products a section displays — rather than pulling random items from the database. `collection_list` resolves the same way `collection` does (see below), just into an array at `{{ settings.<id> }}` — each collection in it still has its own `products_to_show`-capped `products`.

### How they work

1. Developer defines the field

Add `"type": "collection"` (or `"type": "product_list"`) to the `schema` array. Give it a meaningful `id` and `label`.

2. Store owner picks in the sidebar

In the visual store builder, the settings panel shows a searchable dropdown populated with the store's real collections (or products). The selected item's id is saved as the setting value.

3. The renderer resolves it for you

For a `collection` field, the renderer resolves the picked id to a full collection object and exposes it as `{{ collection }}` (the first picker) and `{{ picked.<fieldId> }}` (every picker) — loop `{{#collection.products}}` directly, no JS fetch needed. For `product_list`, the picked ids are resolved into product objects in place at `{{ settings.<id> }}`, so you can loop `{{#settings.picks}}` directly. `settings.<fieldId>` always keeps the raw id string too, for data attributes or SDK calls.

### Collection picker — server-rendered, no JS fetch

**sections/featured-collection.bit**

```html
<template>
  <section>
    <div class="slider-header">
      <h3>{{settings.heading}}</h3>
      {{#settings.show_link}}
      <a href="{{settings.link_url}}">View All</a>
      {{/settings.show_link}}
    </div>
    <div class="product-grid">
      {{#collection.products}}
        <a class="card" href="{{url}}">
          <img src="{{image}}" alt="{{title}}" loading="lazy">
          <p>{{title}}</p>
          <p>{{price}} {{#onSale}}<s>{{compareAtPrice}}</s>{{/onSale}}</p>
        </a>
      {{/collection.products}}
      {{^collection.products}}<p>Pick a collection in the sidebar.</p>{{/collection.products}}
    </div>
  </section>
</template>

<schema>
{
  "schema": [
    { "id": "heading",    "label": "Section heading",    "type": "text",       "default": "Trending Now" },
    { "id": "collection", "label": "Featured collection","type": "collection"                            },
    { "id": "products_to_show", "label": "Products to show", "type": "range",  "default": 8, "min": 2, "max": 20, "step": 1 },
    { "id": "show_link",  "label": "Show view-all link", "type": "checkbox",   "default": true           },
    { "id": "link_url",   "label": "View all URL",       "type": "url"                                   }
  ],
  "blocks": []
}
</schema>
```

> **Note:** `products_to_show` is a recognized field id: when present, the renderer caps `{{ collection.products }}` (and each block's own picked collection) to that many items before the template ever sees them.

### Product picker — fetched client-side

A single `product` field gives you the picked id in `settings.<id>` — there's no server-side resolution for a bare product picker, so fetch it with the SDK:

**sections/hero-product.bit**

```html
<template>
  <div class="hero-product" data-product-id="{{settings.featured_product}}">
    <div class="product-display"></div>
  </div>
</template>

<script>
  var card = document.currentScript.closest('[data-section]').querySelector('.hero-product');
  var productId = card.dataset.productId;

  if (productId) {
    // prebit.products.get() returns RAW field names (name/imageUrl), not the
    // friendly title/image {{product}} uses in <template> — see the Products SDK doc.
    prebit.products.get(productId).then(function (p) {
      if (!p) return;
      card.querySelector('.product-display').innerHTML =
        '<img src="' + p.imageUrl + '" alt="' + p.name + '">' +
        '<h2>' + p.name + '</h2>' +
        '<p>' + p.price + '</p>' +
        '<button onclick="prebit.cart.add({productId:\'' + p.id + '\',quantity:1}).then(function(){prebit.cart.open();})">Add to Cart</button>';
    });
  }
</script>

<schema>
{
  "schema": [
    { "id": "featured_product", "label": "Featured product", "type": "product" }
  ],
  "blocks": []
}
</schema>
```

### Blocks with per-block collection pickers

For a "Shop by Collection" grid where the store owner adds multiple collection blocks, give each block its own `collection` field. The renderer resolves each block's pick the same way it resolves the section-level one — available inside the block as `{{ collection }}` (scoped to that block).

> **Note:** If a particular block has no collection picked yet, that block has no `collection` key of its own — `{{ collection }}` inside it then falls back to the*section's* collection (the parent-scope lookup described above), not to nothing. Guard with `{{#settings.collection}}` if you need to detect "not picked yet" explicitly.

```json
{
  "schema": [
    { "id": "heading", "label": "Section heading", "type": "text", "default": "Shop by Collection" }
  ],
  "blocks": [
    {
      "type": "collection_card",
      "name": "Collection Card",
      "settings": [
        { "id": "collection", "label": "Collection", "type": "collection" },
        { "id": "label",      "label": "Custom label (optional)", "type": "text", "default": "" }
      ]
    }
  ]
}
```

```html
<template>
  <section>
    <h2>{{settings.heading}}</h2>
    <div class="col-grid">
      {{#blocks}}
      <a class="card" href="{{collection.url}}">
        <img src="{{collection.image}}" alt="{{collection.title}}">
        <p>{{#settings.label}}{{settings.label}}{{/settings.label}}{{^settings.label}}{{collection.title}}{{/settings.label}}</p>
      </a>
      {{/blocks}}
    </div>
  </section>
</template>
```

---

## Metaobject pickers

`metaobject` and `metaobject_list` let the store owner pick entries of a metaobject definition (a custom structured-content type, e.g. "Author" or "Testimonial") — set `metaobjectType` to that definition's type to scope the picker to just its entries. Unlike every field above, the picked value is looked up by `handle`, not a database id — a metaobject entry's handle is already the one stable identifier the admin editor and its own renderable page both key off.

The resolved entry's `fields` are flattened onto it directly — so for an `Author` entry with a `name` field, you read `{{ settings.<id>.name }}`, not `{{ settings.<id>.fields.name }}`.

**sections/testimonial.bit**

```html
<template>
  <section>
    {{#with settings.author}}
      <blockquote>{{quote}}</blockquote>
      <p>&mdash; {{name}}</p>
    {{/with}}
    {{^settings.author}}<p>Pick an author in the sidebar.</p>{{/settings.author}}
  </section>
</template>

<schema>
{
  "schema": [
    { "id": "author", "label": "Author", "type": "metaobject", "metaobjectType": "author" }
  ],
  "blocks": []
}
</schema>
```

---

## Menu pickers

The `menu` and `menu_list` field types let the store owner choose *which* saved menu (built under `Menus` in the dashboard) a section uses — the same pick-from-the- store's-own-data pattern as `collection`/`product`, just for navigation.

Pick one in the sidebar, and the renderer resolves it in place at `{{ settings.<id> }}` into the full menu object — `title` and `items[]`, each item already carrying a real `url` (collection/product/page links are resolved server-side, same as the top-level `menus` context variable). `menu_list` resolves the same way into an array. No `findMenu` call needed for a field you declared this way — that function is still there for reading a menu by handle directly, outside of a schema field.

**sections/footer-nav.bit**

```html
<template>
  <nav class="footer-nav">
    {{#with settings.footer_menu}}
      <h4>{{title}}</h4>
      <ul>
        {{#each items}}
          <li><a href="{{url}}">{{label}}</a></li>
        {{/each}}
      </ul>
    {{/with}}
    {{^settings.footer_menu}}<p>Pick a menu in the sidebar.</p>{{/settings.footer_menu}}
  </nav>
</template>

<schema>
{
  "schema": [
    { "id": "footer_menu", "label": "Footer menu", "type": "menu" }
  ],
  "blocks": []
}
</schema>
```

> **Note:** A menu the field once pointed to can be renamed or deleted after the fact — if its handle no longer resolves, `settings.<id>` is simply `undefined`, same as a deleted collection/product. Guard with `{{#settings.<id>}}`/`{{^settings.<id>}}` as in the example above.

## Using settings in templates

Every field you define in `schema` becomes available as `{{ settings.<id> }}` in the `<template>` block:

```html
<section style="background: {{ settings.bg }}; padding: 4rem 1.5rem;">
  <h2 style="font-family: '{{ settings.titleFont }}', sans-serif;">
    {{ settings.heading }}
  </h2>
</section>
```

For dynamic data fetched client-side, embed the setting value in a `data-` attribute so the script can read it after the template renders:

```html
<template>
  <section class="product-grid-section" data-product-id="{{settings.featured_product}}" data-columns="{{settings.columns}}">
    <h2>{{settings.heading}}</h2>
    <div class="product-grid"></div>
  </section>
</template>

<script>
  var box = document.currentScript.closest('[data-section]').querySelector('.product-grid-section');
  var productId = box.dataset.productId;
  var columns   = box.dataset.columns || '3';

  box.querySelector('.product-grid').style.gridTemplateColumns = 'repeat(' + columns + ', 1fr)';
</script>
```

> **Tip:** Scope queries with `document.currentScript.closest('[data-section]')` (not a bare `document.querySelector()`) when you need to make sure your selectors don't accidentally match elements in other sections on the same page.

---

## Blocks (repeatable items)

Blocks let the store owner add/remove/reorder sub-items within a section from the sidebar — slides in a carousel, items in a FAQ, team members, etc.

```json
{
  "schema": [
    { "type": "text", "id": "heading", "label": "Section heading", "default": "FAQ" }
  ],
  "blocks": [
    {
      "type":  "faq_item",
      "name":  "FAQ Item",
      "limit": 20,
      "settings": [
        { "type": "text",     "id": "question", "label": "Question", "default": "What is your return policy?" },
        { "type": "textarea", "id": "answer",   "label": "Answer",   "default": "" }
      ]
    }
  ]
}
```

```html
<section>
  <h2>{{ settings.heading }}</h2>
  <div class="faq">
    {{#blocks}}
    <details class="faq-item">
      <summary>{{ settings.question }}</summary>
      <p>{{ settings.answer }}</p>
    </details>
    {{/blocks}}
  </div>
</section>
```

---

## Sibling files & `@import`

A section can have extra loose files alongside its `.bit` file — plain `.css` or `.js`, never `.bit` or `.html`. Useful for splitting a large section's styles/scripts into smaller pieces, or sharing a helper between the `<style>` and `<script>` blocks of the same section.

Expand a section's row in the file tree (the chevron next to it) to see, add, or remove its sibling files. Reference one from inside `<style>` or `<script>` with `@import`:

**sections/hero-banner.bit — <style> block**

```css
@import "./hero-banner-extra.css";

.hero { padding: 4rem 1.5rem; }
```

| Import target | Resolves against | Valid inside |
| --- | --- | --- |
| `./name.ext` | this section's own sibling files | matching block only — .css in <style>, .js in <script> |
| `../snippets/name.ext` | the store-wide snippet pool (see Snippets) | matching block + matching snippet kind |

> **Note:** `@import` is only valid inside `<style>`/`<script>` — `<template>` still uses `{{> name }}` partials for HTML reuse. The two are not interchangeable: partials render Handlebars-compiled HTML against a context; `@import` just inlines raw CSS/JS text, recursively, before the section's own CSS/JS is scoped/wrapped.

> **Warning:** Resolution happens fresh on every render (capped at 30 total imports per block, to catch cycles) — not at save time — so editing a shared snippet propagates to every section importing it on the next render, with no stale copies. A missing file, wrong-kind import (e.g. a `.js` snippet inside `<style>`), or cap overrun becomes a visible `/* @import error: ... */` comment in the output rather than a thrown exception.

---

## Adding the section to your store

Once saved, go back to the visual store builder and open **Add section**. Your section is listed with a live preview, grouped by its category. Adding one creates a section instance with `type: "custom"` and `settings.__sectionKey` pointing to your section definition. The sidebar automatically shows the settings form based on your schema.

### Where it can be added, its category and starting content

Four optional keys in the schema control how **Add section** offers it. They work like Shopify's keys of the same names.

**sections/product-faq.bit — <schema>**

```json
{
  "category": "Text and media",
  "enabled_on": { "templates": ["product"] },
  "presets": [
    {
      "name": "Product FAQ",
      "settings": { "heading": "Questions" },
      "blocks": [
        { "type": "question", "settings": { "q": "How does it fit?" } },
        { "type": "theme:button", "settings": { "label": "Contact us" } }
      ]
    }
  ],
  "schema": [ ... ],
  "blocks": [ ... ]
}
```

| Key | What it does |
| --- | --- |
| `category` | The group it is listed under: Header, Banners, Text and media, Products, Collections, Forms, Reviews and social, Footer, or a name of your own. |
| `enabled_on` | Only where it lists: { "templates": [...], "groups": [...] }. Listing only templates means those pages' own sections, not the header or footer. |
| `disabled_on` | Never where it lists. Wins over enabled_on. |
| `presets` | Named starting points. Each one is its own entry in Add section, with its own settings and blocks (theme blocks as "theme:<key>"). |

| Names | Values |
| --- | --- |
| templates | home, product, collection, all-collections, cart, search, blog (a post), blogs (the list), 404, password, page (every content, policy and custom page), metaobject, or "*". Shopify's index, article and list-collections also work. |
| groups | header, footer, template (a page's own sections), or "*". |

> **Note:** A section with none of these keys is placed by how your theme already uses it. A section the theme only puts on product pages is only offered on product pages, and one it only puts in the header stays in the header. Anything else can go in any page's own sections. The header and footer only take their own sections and thin strips such as an announcement bar or marquee. A new copy starts with the blocks of the theme's first copy, or one of each block type.
