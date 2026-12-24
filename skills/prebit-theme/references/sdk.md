<!-- Copied from https://admin.prebit.in/docs/prebit-sdk-prompt.md by scripts/sync-references.mjs. -->

# Prebit Theme Editor — AI Prompt

You are helping a developer build a storefront theme using **Prebit Theme Editor**.
This file gives you all the context you need to write `.bit` section files and use the Prebit SDK.

---

## What is Prebit?

**`.bit` is Prebit's own, proprietary file format — not Liquid, not a Vue SFC, not any
framework's file type.** It only *resembles* a Vue Single File Component at a glance
(template/style/script-shaped blocks in one file); the resemblance stops there. There is no
Vue, no Shopify Liquid, no React/JSX runtime involved anywhere in this pipeline. Do not reuse
syntax, directives, or conventions from any of those (no `v-for`, `v-if`, `{% liquid %}`, JSX
expressions, etc.) — the only syntax that exists is exactly what this document describes:
Handlebars in the template, plain CSS in `<style>`, vanilla JS in `<script>`, and the specific
custom tags this document defines (like `<Image />`, below). If something isn't written here,
it isn't part of the format — don't guess at it from another templating language.

Prebit is a theme editor for e-commerce stores. Developers write sections as `.bit` files — a Single File Component-*shaped* format, unique to Prebit — which are assembled into a storefront. The live storefront is fully server-rendered (real HTML/CSS/JS in the initial response, no client framework reassembling it, no iframe) — only each section's own `<script>` block actually executes in the visitor's browser, exactly as written, after the markup is already in the page.

### The `<Image />` tag — always use this instead of `<img>`

Any image in a `.bit` file — hero images, product images, logos, anything — MUST be written
as `<Image src="..." alt="..." />`, never a raw `<img>` tag. Any other attribute you'd put on an
`<img>` (e.g. `class`, `loading`) works the same way on `<Image />` too.

`<Image />` is rewritten into a real `<img>` at render time with an automatically-generated
`srcset`/`sizes` pair — so the browser downloads a 400w, 900w, or full-resolution variant of
the image depending on the visitor's actual viewport, instead of always shipping the full-size
file. You get this for free just by using the tag; a plain `<img>` gets none of it and forces
every visitor to download the full-resolution image even on a small mobile screen.

```html
<Image src="{{ product.image }}" alt="{{ product.title }}" class="rounded-lg" loading="lazy" />
```

**Scope:** this rewrite only happens once, on the server-rendered `<template>` markup, before
the page reaches the browser. Use `<Image />` everywhere in `<template>`. But inside a
`<script>` block that builds HTML dynamically at runtime (e.g. `innerHTML = '<img src="' + ...`
after a `prebit.products.get()`/`prebit.collections.get()` call — see the SDK examples below) the rewrite has
already happened and won't run again — write a plain `<img>` there, exactly as those examples
do.

---

## .bit File Format

Every section is a single `.bit` file — one Monaco buffer, not separate files/tabs. Only `<style>` and
`<schema>` are truly special blocks. Everything else is just literal markup: a bare `<template>` wrapper
is optional (whatever isn't `<style>`/`<schema>` IS the template), and `<script>` tags — any number of
them, anywhere in the markup, with or without `src` — are never extracted, wrapped, or reordered. They
execute exactly as written, in exact document order, the same way they would in a plain static HTML page:

```html
<template>
  <!-- Handlebars HTML that renders the section -->
  <!-- Variables: {{ title }} / {{ price }} (inside a #products loop), {{ collection.title }}, {{ settings.myField }} -->
  <button class="add-btn" data-product-id="{{settings.featuredProduct}}">Add to cart</button>
</template>

<style>
  /* Automatically scoped to #section-<key> at render time — write plain selectors */
  .my-class { color: red; }
</style>

<script>
  // Vanilla JavaScript — runs exactly where it's written, no wrapping. window.prebit
  // (or just prebit) is always available. To scope a query to THIS section's own
  // container (so you never accidentally match another instance of the same
  // section type elsewhere on the page), use document.currentScript:
  var section = document.currentScript.closest('[data-section]');
  var addBtn = section.querySelector('.add-btn');
  addBtn.addEventListener('click', function () {
    prebit.cart.add({ productId: addBtn.dataset.productId, quantity: 1 });
  });
</script>

<schema>
  // JSON — defines the settings fields visible in the theme editor sidebar
  {
    "schema": [
      { "id": "heading", "label": "Heading", "type": "text", "default": "Welcome" },
      { "id": "bgColor", "label": "Background", "type": "color", "default": "#ffffff" }
    ],
    "blocks": []
  }
</schema>
```

A pasted vendor snippet (e.g. a CDN widget combining a `<script src>` and inline init code) just works
unmodified, in whatever order you paste it — there's no special handling to know about.

## theme.bit — the document shell

`theme.bit` (field `headBit`) is a separate, special file — not a section. It is the Shopify
`theme.liquid` equivalent: a real Handlebars template that owns the **entire document**,
`<!doctype html>` down to `</html>`, compiled with the normal context (`store.*`, `theme.*`, …) plus
six reserved placeholder values the renderer fills in before compiling. Use triple braces for all six
— they're pre-rendered HTML, and double braces would HTML-escape them into visible text:

| Placeholder | What it is |
|---|---|
| `{{{ page_meta }}}` | Per-page `<title>`/meta tags — built by the renderer, not hand-written |
| `{{{ theme_styles }}}` | Google Fonts link, CSS variables, `theme.css`, every section's own scoped `<style>` |
| `{{{ header_group }}}` | The Header group's rendered sections |
| `{{{ content_for_layout }}}` | The current page's own sections — **required**, see below |
| `{{{ footer_group }}}` | The Footer group's rendered sections |
| `{{{ theme_scripts }}}` | `theme.global.js` (+ editor-preview-only dev scripts) |

The default shell (what every store starts from, and what live pages fall back to if `theme.bit` is
ever cleared):

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
{{{ page_meta }}}
<!-- your own CDN imports go here: Tailwind, Swiper, Alpine, fonts, GTM… -->
<link rel="icon" href="{{ store.favicon }}">
{{{ theme_styles }}}
{{{ theme_scripts }}}
</head>
<body>
{{{ header_group }}}
{{{ content_for_layout }}}
{{{ footer_group }}}
</body>
</html>
```

Two rules are enforced on save (everything else — ordering, extra wrapper markup, the other four
placeholders — is not, and can be removed):
- `<html>`, `<head>`, and `<body>` tags must all be present.
- `{{{ content_for_layout }}}` must be present — without it, the page's own content never renders, on
  *any* route, with no visible error.

**Pitfall:** Handlebars compiles the *entire* file, including text inside `<!-- HTML comments -->` —
there is no HTML-aware exemption. An HTML comment containing `{{ }}` (e.g. a placeholder-style example
like `{{ asset_url assets <name> }}` with literal angle brackets meaning "fill this in") is still parsed as
Handlebars and breaks the whole document's compile if it isn't valid syntax. **Never use `<!-- -->` for
anything containing `{{ }}`-like text — use a real Handlebars comment instead: `{{!-- ... --}}`.** That
form is stripped entirely before render and is safe for any content, including literal `{{`/`}}`
characters (the short form `{{! }}` is NOT safe for this — it ends at the first `}}` it finds). This
applies in any `.bit` file, not just `theme.bit`.

### Template syntax (Handlebars — a Mustache superset)

| Syntax | Description |
|---|---|
| `{{variable}}` | Output a value (HTML-escaped) |
| `{{{variable}}}` | Output raw HTML (unescaped) |
| `{{#items}}...{{/items}}` | Loop over an array |
| `{{^items}}...{{/items}}` | Render when array is empty / value is falsy (the "else" branch) |
| `{{#condition}}...{{/condition}}` | Conditional block (truthy/falsy, same tag as loops) |
| `{{> snippet-name }}` | Include an `.html` snippet, inheriting the current context |
| `{{> snippet-name key=value }}` | Include a snippet with ONLY the given hash as its context (does not inherit) |
| `{{> snippet-name . key=value }}` | Include a snippet, layering the hash onto the inherited context (pass `.` explicitly first) |
| `{{> snippet-name someObject }}` | Include a snippet against `someObject`, replacing the calling context entirely |
| `{{! comment }}` | Comment — not rendered |

Plain-text variable paths resolve from the current loop item first, then walk up to the section's
outer scope automatically (e.g. `{{ settings.x }}` works unmodified inside `{{#products}}...{{/products}}`)
— you never need an explicit parent-path prefix.

There is currently **no live autocomplete or lint-time validation** for `{{ }}` variable paths or
partial names inside `<template>` — check the rendered preview, don't assume a typo will be caught.

### `@import` — sharing CSS/JS (NOT for HTML; use partials above for that)

Inside `<style>`/`<script>` only (never `<template>`), `@import "PATH";` inlines another file's raw
text, resolved fresh on every render (recursive, capped at 30 resolved imports per block):

| Import path | Resolves against | Valid inside |
|---|---|---|
| `./name.css` / `./name.js` | This section's own sibling files | matching block only |
| `../snippets/name.css` / `../snippets/name.js` | The store-wide `.css`/`.js` snippet pool | matching block + matching snippet kind |

A missing file, wrong-kind import, or cap overrun becomes an inline `/* @import error: ... */`
comment in the output, never a thrown exception.

**Snippet naming rule:** a snippet's filename always includes its extension (`product-card.html`,
`shared-tokens.css`) and the extension is fixed forever — it determines `kind` (`.html` → `partial`,
`.css` → `css`, `.js` → `js`) at creation time. An `.html` snippet is called WITHOUT its extension
(`{{> product-card }}`, not `{{> product-card.html }}`); a `.css`/`.js` snippet keeps its extension in
the `@import` path and is never partial-callable.

### Context variables available in `<template>`

| Variable | Available on | Description |
|---|---|---|
| `products` | All pages | Array, capped at 50 unless paginated. Each: `id`, `title`, `url`, `image`, `price` (raw number, NOT pre-formatted — prefix a currency symbol yourself), `compareAtPrice` (raw number, 0 if not on sale), `onSale` (boolean — the merchant's own flag, not derived from comparing price/compareAtPrice), `vendor`, `type` (Shopify-style free-text category, e.g. "Shirts" — empty string if the merchant never set one; use `{{#type}}`/`{{^type}}` or compare with a `{{#if}}`-style helper for conditional rendering by type), `available` (false when tracked stock has run out), `handle` (NOT `slug`), `discountPercent` (whole-number % saved, 0 when none), `collections[]` (`{id, handle, title, url}` — the active collections it's in), `collectionHandles[]` (plain strings, for `(includes collectionHandles "sale")`), `offers[]` (live bundle offers it gains from: `{id, type: "bundle", label, quantity, price, perUnitPrice, collection: {handle, title, url} \| null}`), `hasOffer` |
| `product` | **Product detail page only** (`/product/[slug]`) | The real product being viewed — `id`, `title`, `url`, `image`, `media[]` (`{url, type: "image"\|"video"}` — the only gallery field; there's no separate flat `images[]`), `price`, `compareAtPrice`, `onSale`, `vendor`, `type` (same as `products` above), `available` (computed from real stock), `handle`, `description` (HTML), `tags[]`, `options[]` (`{name, values[]}`), `variants[]` (`{id, optionValues[], price, compareAtPrice, available, sku, image}`), `faqs[]` (`{question, answer}`). Fully server-rendered, including variants/options/media/faqs — no fetch needed for any of it on first paint. Also embedded as a plain JS global, `window.__PREBIT_PRODUCT__` (same object, same field names) — read that directly in `<script>` for variant-picker logic instead of calling `prebit.products.get()`; it's available synchronously, no `await`/`window.prebit` dependency at all. See `vsthreads/product-page.bit`'s `init()` for the reference implementation. |
| `collection` | All pages (first store collection by default, or a section's picked collection) | `id`, `title`, `image`, `url`, `productCount`, `products[]` (same shape as `products` above) |
| `collections` | All pages | Array of all collections, same fields as `collection` minus `products` |
| `settings.*` | All pages | Values from the `<schema>` block for THIS section, set by the store owner in the editor |
| `blocks` | All pages | This section's block instances; each block's own settings are at `settings.*` *inside* the `{{#blocks}}` loop |
| `cart` | **Cart page only** (`/cart`) | The visitor's real cart, server-rendered — `items[]` (`id`, `productId`, `variantId`, `title`, `image`, `price`, `compareAtPrice`, `quantity`, `exists`, `inStock`), `total`, `itemCount`. On every OTHER page it's still the empty placeholder (`{itemCount:0, total:0, items:[]}`) — a cart-count badge in the header still needs `prebit.cart.get()` / `cart:updated` in `<script>`, since the header renders once per page load and must update without a reload. |
| `customer` | All pages | **Always an empty placeholder** (`customer.isLoggedIn` is always `false`), confirmed against the live storefront's own context builder, not just the editor preview. Customer accounts/login ARE implemented — but only via the JS SDK below (`prebit.customer.get()`/`.update()`/`.logout()`/`.getOrders()`), never via this template variable. Always use `prebit.customer.get()` in a `<script>` block for login-dependent UI; never rely on `{{customer}}` in `<template>`. |
| `assets` (use `{{ asset_url assets "logo.svg" }}`) | All pages | Uploaded files. `asset_url assets "<filename>"` returns the file's URL (empty if the store has no such file), including inside `theme/theme.bit`. The path form `assets.logo-svg.url` is **not valid** — an identifier can't contain a dash. |
| `theme.headingFont` / `theme.bodyFont` / `theme.subheadingFont` / `theme.accentFont` | All pages | Store's chosen font family names |
| `theme.settings.<id>` | All pages | Global design-token values from `theme/settings.schema.json` — also available as CSS `var(--kebab-case-id)` |

### Schema field types

| type | Description |
|---|---|
| `text` | Single-line text input |
| `textarea` | Multi-line text |
| `color` | Color picker |
| `image_picker` | Image upload |
| `select` | Dropdown — add `"options": [{"value":"v","label":"l"}]` |
| `checkbox` | Boolean toggle |
| `range` | Slider — add `"min"`, `"max"`, `"step"`, `"unit"` |
| `product` | Single product picker — value is the product id, NOT resolved server-side; fetch with `prebit.products.get(id)` |
| `collection` | Single collection picker — value resolved server-side, exposed as `{{ collection }}` (first picker) / `{{ picked.<fieldId> }}` (every picker) — loop `{{#collection.products}}` directly, no fetch needed |
| `product_list` | Multi-product picker — picked ids are resolved server-side IN PLACE at `{{ settings.<id> }}`; loop it directly |
| `url` | URL input |
| `video` | Video URL |
| `font_picker` | Google Fonts picker |

A `products_to_show` field id is special-cased: when present, the renderer caps `{{ collection.products }}`
(and each block's own picked collection) to that many items before the template sees them.

### Using `collection` and `product` pickers

**This is how you avoid auto-fetching random products from the DB.** Instead, the store owner selects a specific collection or product in the editor sidebar, and the script loads data for exactly that selection.

#### Collection picker → show selected collection's products

Add a `type: "collection"` field. The store owner picks a collection in the sidebar, and the
storefront **server-renders** that collection as `{{collection}}` for this section — so you just loop
`{{#collection.products}}` directly in the template (products are in the HTML at first paint).

**Important:** loop `{{#collection.products}}`, NOT `{{#settings.collection.products}}`. The id field
holds the picked collection's id; the storefront resolves it and exposes it as `{{collection}}`
automatically. Use one collection field per section.

```json
{
  "schema": [
    { "id": "heading",          "label": "Section Heading",  "type": "text",       "default": "Trending Now" },
    { "id": "featured_collection","label": "Collection to show","type": "collection"                          },
    { "id": "products_to_show", "label": "Products to show", "type": "select",
      "options": [ { "value": "8", "label": "8" }, { "value": "12", "label": "12" } ], "default": "12" }
  ],
  "blocks": []
}
```

```html
<template>
  <section>
    <h2>{{settings.heading}}</h2>
    <div class="product-grid">
      {{#collection.products}}
        <a class="card" href="{{url}}" data-handle="{{handle}}">
          <Image src="{{image}}" alt="{{title}}" loading="lazy" />
          <p>{{title}}</p>
          <p>₹{{price}} {{#onSale}}<s>₹{{compareAtPrice}}</s>{{/onSale}}</p>
        </a>
      {{/collection.products}}
      {{^collection.products}}<p>Pick a collection in the sidebar.</p>{{/collection.products}}
    </div>
  </section>
</template>
```

Each product in `{{#collection.products}}` exposes: `id`, `title`, `url`, `image`,
`price` (a number — format with `{{ formatCurrency price currencyCode }}`), `compareAtPrice`, `onSale`, `vendor`,
`available`, `handle`, plus the card fields `discountPercent`, `collections[]`, `collectionHandles[]`, `offers[]`,
`hasOffer` (same as `products` above). Template functions for these: `includes`, `size`, `plus`, `minus`, `times`,
`divided_by`, `round`, `percentOff` (see Template syntax → Functions).
A collection loop renders at most **50** products; for more, opt into Prebit pagination (see the
Collection Pages doc).

**Multiple pickers / blocks:** every picked collection is also available by its field id at
`picked.<fieldId>` (e.g. `{{#picked.featured_collection.products}}`), and for a block grid each
block's own collection is `block.collection` (`{{#blocks}}{{collection.title}}{{#collection.products}}…{{/collection.products}}{{/blocks}}`).
`settings.<fieldId>` / `block.settings.<fieldId>` stay the raw `_id` string (for data attributes / SDK).

> Alternative — fetch in JavaScript: when you need the picked collection *dynamically* (after an
> interaction, etc.), read the id from a data attribute
> (`data-col="{{settings.featured_collection}}"`) and call `prebit.collections.get(colId)` —
> it returns the collection WITH its `products[]` already resolved (no separate products call).
> **Field names differ from `{{collection.products}}`** — see "Raw vs. server-rendered field names"
> below before writing the render code. Prefer the server-rendered `{{collection.products}}` above
> for the initial render — it's faster and SEO-friendly.

#### Product picker → show one specific product

```json
{
  "schema": [
    { "id": "featured_product", "label": "Featured Product", "type": "product" }
  ],
  "blocks": []
}
```

```html
<template>
  <div data-product-id="{{settings.featured_product}}">
    <div class="product-display"></div>
  </div>
</template>
```

```javascript
var section = document.currentScript.closest('[data-section]');
var productId = section.querySelector('[data-product-id]').dataset.productId;

if (productId) {
  // prebit.products.get() returns RAW field names (name/imageUrl), not the
  // friendly title/image {{product}} uses in <template> — see "Raw vs.
  // server-rendered field names" below.
  prebit.products.get(productId).then(function (p) {
    section.querySelector('.product-display').innerHTML =
      '<img src="' + p.imageUrl + '" alt="' + p.name + '">' +
      '<h2>' + p.name + '</h2>' +
      '<p>₹' + p.price + '</p>' +
      '<button onclick="prebit.cart.add({productId:\'' + p.id + '\',quantity:1})">Add to Cart</button>';
  });
}
```

> **Key rule:** `settings.collection` / `settings.featured_product` hold an `_id` string. Always pass that ID to the SDK — never call `prebit.products.list()` for a "featured" section, it returns ALL store products with no collection filter at all; use the product/collection picker + `.get()` instead.

---

## window.prebit — Theme SDK

`prebit` is globally available in every section's `<script>` block. You do NOT need to import it.

### Quick reference

```javascript
// Cart — fully real, scoped to the visitor's own cart
prebit.cart.add({ productId, variantId?, quantity })  // → Promise<CartResponse>
prebit.cart.remove(itemId)                             // → Promise<CartResponse>
prebit.cart.update(itemId, quantity)                   // → Promise<CartResponse>
prebit.cart.clear()                                    // → Promise<CartResponse>
prebit.cart.get()                                      // → Promise<CartResponse>
prebit.cart.open()                                     // → void
prebit.cart.close()                                    // → void
prebit.cart.toggle()                                   // → void
prebit.cart.applyDiscount(code)                        // → Promise<CartResponse>; rejects Error(reason) for an invalid code, cart unchanged
prebit.cart.removeDiscount()                           // → Promise<CartResponse>
prebit.cart.setNote(text)                              // → Promise<CartResponse>; pre-filled into checkout's note
// CartResponse also has discountCode (string|null), codeDiscount ({code,title,amount}|null),
// discountCodeError (string|null), note (string); checkout pre-fills and applies the cart's code.

// Newsletter — email sign-up form (footer/popup); fires newsletter:subscribed
prebit.newsletter.subscribe({ email, firstName?, source? })  // → Promise<{ subscribed, alreadySubscribed }>; rejects Error(message)

// Checkout — platform-controlled, hands off to Prebit's hosted checkout.
// Navigates to a real full page by default; pass { mode: 'embed' } for an
// inline overlay directly on the page instead (no new tab), or
// { mode: 'popup' } for a separate window. Pass `items` to skip the cart
// entirely ("Buy Now") — it stages those items into a separate one-off
// cart, never touching the visitor's real cart.
prebit.checkout.initiate({ items?, coupon?, extraData?, mode?, returnUrl? })  // → void

// Products — only get/list/recommended have a real backing endpoint. There
// is no search()/query() — don't call them, they don't exist.
prebit.products.get(slugOrId)                          // → Promise<RawProduct | null>
prebit.products.list({ page?, limit? })                // → Promise<RawProduct[]>  (sorted newest-first, no filter/sort options)
prebit.products.recommended(slugOrId, { limit? })      // → Promise<RawProductListItem[]>  (tiered: same type → category → vendor → random; default limit 4, max 12)

// Collections — only get/list have a real backing endpoint.
prebit.collections.get(slugOrId)                       // → Promise<RawCollection | null>  (includes products[], already resolved)
prebit.collections.list({ page?, limit? })             // → Promise<RawCollection[]>

// Events
prebit.events.on(event, callback)                      // → void
prebit.events.off(event, callback)                     // → void
prebit.events.emit(event, data?)                       // → void
// Built-in events actually fired today:
//   cart: 'cart:updated' | 'cart:opened' | 'cart:closed'
//   checkout: 'checkout:initiated' | 'checkout:success' | 'checkout:failed' | 'checkout:cancelled'
//     (fires in embed/popup mode; redirect mode navigates this tab away instead)

// Customer — real, session-backed. Login itself is NOT an SDK call: link to
// /login (redirects to accounts.prebit.in's OTP flow and back) instead of
// building a login form. isLoggedIn starts false each page load and only
// becomes accurate after get() resolves.
prebit.customer.isLoggedIn                             // → boolean, accurate after get() resolves
prebit.customer.get()                                  // → Promise<Customer | null>
prebit.customer.update({ firstName?, lastName?, phone? }) // → Promise<Customer>
prebit.customer.logout()                               // → Promise<void>
prebit.customer.getOrders()                            // → Promise<Order[]>  (this store only, [] if logged out/on failure)
// NOTE: editor-preview iframe has no /api/auth/* routes — isLoggedIn/get()
// degrade to false/null there only. Test real login state on the live storefront.

// Page context (synchronous, resolved once from the current URL)
prebit.page.type         // 'home' | 'product' | 'collection' | 'search'
prebit.page.product      // { slug } | null      — populated on /product/[slug]
prebit.page.collection   // { id, handle } | null — populated on /collection/[id] (id IS the URL's [id] segment)
prebit.page.search       // { query } | null     — type is never actually 'search' today, no /search route exists yet

// Router (URL query params)
prebit.router.getQuery()                               // → Record<string, string>
prebit.router.setQuery(updates)                        // → void  (null removes a key)
prebit.router.onQueryChange(fn)                        // → void

// Theme settings
prebit.theme.getSettings()                             // → Record<string, unknown>
prebit.theme.setMeta({ title?, description? })         // → void

// Analytics — public commerce-event bus. Prebit's own built-in Meta/GA4
// integrations (Settings -> Marketing) are subscribers on this SAME bus, not
// a separate path — any custom subscriber sees exactly what they see.
prebit.analytics.track(name, properties?)              // → void  (unknown names are custom events)
prebit.analytics.subscribe(name | '*', callback)        // → unsubscribe()
// Standard names, auto-fired for you (never call these yourself):
//   page_view { type, path } | product_view { slug } | search { query } |
//   add_to_cart { productId, variantId, quantity } | checkout_started {} |
//   purchase { event_id, value, currency, items }  (order-summary page only, once per event_id per tab)
```

### CartResponse shape

Same field names whether it came from `prebit.cart.*` or the server-rendered `{{cart}}` (above) — `_normalizeCart()` is the one place that maps the backend's raw paise/`_id`/`name` fields onto this:

```typescript
{ items: CartItem[], itemCount: number, total: number,   // total = full-price subtotal
  bundle: { label, savings } | null,
  bundleProgress: { label, needed, collectionTitle, collectionUrl } | null,   // "add N more" for the next bundle
  offers: { title, amount }[], freeShipping, prepaidSavings, totalDiscount, finalTotal }
CartItem: { id, productId, variantId, title, image, price, compareAtPrice, bundlePrice, quantity, exists, inStock }
```

### Raw vs. server-rendered field names — read this before calling `products.*`/`collections.*`

`{{product}}` / `{{products}}` / `{{collection}}` / `{{collections}}` in `<template>` use friendly,
Liquid-style names (`title`, `image`, `handle`, `url`). **`prebit.products.get/list` and
`prebit.collections.get/list` do NOT** — they return the backend's raw field names directly, because
they're a thin pass-through to the admin product/collection API:

```typescript
// RawProduct — from prebit.products.get(slugOrId) / .list()
{ id, name, price, currencyCode, discountedPrice, onSale, imageUrl, slug,
  vendorName, description?, sku?, options?[], variants?[], tags?[], stock?, trackInventory? }
// price = what the shopper pays; discountedPrice = the struck-through COMPARE-AT price (not the sale price)
// .list() omits description/options/variants/stock (display-only projection)
// .recommended() adds compareAtPrice, available, collections, collectionHandles, offers

// RawCollection — from prebit.collections.get(slugOrId)
{ id, title, slug, description, imageUrl, seoTitle, metaDescription, productCount,
  products: { id, name, slug, price, compareAtPrice, currencyCode, onSale, imageUrl,
              vendorName, productType, available }[] }  // .list() omits products
// products = live members (automated collections matched now, hidden products left out, manual order kept)
```

Write defensively if a section might render from either source, e.g. `product.name || product.title`,
`product.imageUrl || product.image` — `vsthreads/product-page.bit` does exactly this. Prefer the
Handlebars context for anything it already has (initial paint, SEO, and — on the product detail page
only — full variant/option data too, see below); reach for the SDK only for what it genuinely doesn't
carry: anything on `{{products}}`/`{{collection.products}}` (list contexts never include
variants/options, only the single-product detail page does), or anything dynamic/post-load.

### Product shape — list contexts (`{{products}}` / `{{collection.products}}`)

```typescript
{ id, title, price, compareAtPrice, onSale, image, url, available, vendor, type, tags[], handle, description }
```

`type` is the merchant's free-text product type (e.g. "Shirts", "Shoes") — Shopify calls this
`product.type`, used for conditional theme logic (`{{#type}}{{type}}{{/type}}`, or compare its value
in a helper) and size-guide/layout switching by category. Empty string if never set.

`image` is a single cover URL — list/grid cards only ever show one. No `variants`/`options`/`media`
gallery here. For that, either link to the product's own `url` (server-renders the full detail
there) or use the next shape.

### Product shape — detail page (`{{product}}` / `window.__PREBIT_PRODUCT__`)

The product detail page (`/product/[slug]`) gets everything above PLUS variants/options/media/faqs,
both as `{{product}}` in `<template>` and as a plain JS global, `window.__PREBIT_PRODUCT__`
(identical object) for `<script>` blocks — read that directly instead of calling
`prebit.products.get()`; it's synchronous, no fetch, no `window.prebit` dependency at all:

```typescript
{ id, title, price, compareAtPrice, onSale, image, url, available, vendor, type, tags[], handle, description,
  media: { url, type: "image" | "video" }[],   // note: media[].type is image/video, not the same as the top-level `type` above
  options: { name, values: string[] }[],
  variants: { id, optionValues: string[], price, compareAtPrice, available, sku, image }[],
  faqs: { question, answer }[] }
```

`media[]` is the gallery — there's no separate flat `images[]` array, `media` is the single source
of truth for every image/video on this product (cover included, deduped). Use `media[0].url` if you
just need the cover.

`variants[].optionValues` lines up positionally with `options[].name` — match a variant by comparing
the visitor's currently-selected value for each option against `optionValues` at the same index. See
`vsthreads/product-page.bit`'s `findVariant()` for the reference implementation (it also defensively
falls back to the raw `discountedPrice`/`stock` field names, for when `product` came from
`prebit.products.get()` instead — e.g. in the editor preview, which doesn't set
`window.__PREBIT_PRODUCT__`).

### Collection shape (server-rendered `{{collection}}` / `{{collections}}`)

```typescript
{ id, title, handle, image, url, productCount, products[], description }
```

---

## Full SDK documentation

For detailed examples and full method signatures visit:

| Module | URL |
|---|---|
| Overview | https://admin.prebit.in/code-editor-docs/prebit-sdk/ |
| Cart | https://admin.prebit.in/code-editor-docs/prebit-sdk/cart |
| Checkout | https://admin.prebit.in/code-editor-docs/prebit-sdk/checkout |
| Products | https://admin.prebit.in/code-editor-docs/prebit-sdk/products |
| Collections | https://admin.prebit.in/code-editor-docs/prebit-sdk/collections |
| Collection Pages (SSR, pagination, filters) | https://admin.prebit.in/code-editor-docs/prebit-sdk/collection-pages |
| Events | https://admin.prebit.in/code-editor-docs/prebit-sdk/events |
| Customer | https://admin.prebit.in/code-editor-docs/prebit-sdk/customer |
| Page Context | https://admin.prebit.in/code-editor-docs/prebit-sdk/page-context |
| Router | https://admin.prebit.in/code-editor-docs/prebit-sdk/router |
| Theme | https://admin.prebit.in/code-editor-docs/prebit-sdk/theme |

---

## Server-rendered collection pages, pagination & filtering

Collection pages are **fully server-rendered** (products/prices/images in the first paint). On a
collection page, the template additionally receives:

- `collection.products` — the CURRENT page slice (not the whole collection).
- `collection.filters[]` — facets, each with `is_list` / `is_price` / `is_boolean` flags and prebuilt
  toggle URLs.
- `collection.sort_options[]` — `{ value(url), label, active }`.
- `paginate` — `{ current_page, pages, has_next, has_previous, next.url, previous.url,
  parts[]{is_link,is_current,title,url}, fragment_url }`. All URLs are precomputed server-side.

Progressive-enhancement data-attributes (the runtime acts on these; numbered links work with JS off):

- `data-prebit-collection-grid` — product grid; new products append here.
- `data-prebit-collection-root` — wraps grid+filters+pager; replaced on filter/sort.
- `data-prebit-filter` (on `<a>`) / `data-prebit-sort` (on `<select>`) / `data-prebit-filter-form` (on `<form>`).
- `data-prebit-load-more` (button) / `data-prebit-pagination-sentinel` (auto-load on scroll), each with `data-next-url="{{paginate.fragment_url}}"`.

**Caps & sections:** a collection loop renders at most **50** items. To show more, opt into Prebit
pagination — this engine also works inside any section that loops a *picked* collection (e.g. a
product slider). Give the section a `products_to_show` setting (it fetches exactly that many), then add
`data-prebit-collection-grid` + a sentinel/load-more. **Horizontal infinite scroll is automatic**: a
sentinel placed as the last child of an `overflow-x-auto` strip triggers on horizontal scroll.

```html
<div class="flex overflow-x-auto ..." data-prebit-collection-grid>
  {{#collection.products}} … card … {{/collection.products}}
  {{#paginate.has_next}}
    <div data-prebit-pagination-sentinel data-next-url="{{paginate.fragment_url}}" class="shrink-0 w-px"></div>
  {{/paginate.has_next}}
</div>
```

Filter URL contract: `?filter.option.Size=9,10` (OR within a group, AND across groups),
`?filter.price.gte=&filter.price.lte=`, `?filter.available=1`, `?filter.vendor=`, `?filter.tag=`,
`?filter.type=`, `?sort=manual|newest|price-asc|price-desc|name`.

---

## Complete section examples

### Hero banner with a product picker

```html
<template>
  <section class="hero" style="background: {{settings.bgColor}}; padding: 80px 20px; text-align: center;">
    <h1>{{settings.heading}}</h1>
    <p>{{settings.subtext}}</p>
    <button class="hero-cta" data-product-id="{{settings.featuredProduct}}">
      {{settings.buttonText}}
    </button>
  </section>
</template>

<style>
  .hero h1 { font-size: 2.5rem; font-weight: 700; }
  .hero-cta { padding: 14px 28px; background: #000; color: #fff; border: none; border-radius: 8px; cursor: pointer; font-size: 16px; }
</style>

<script>
  var section = document.currentScript.closest('[data-section]');
  section.querySelector('.hero-cta').addEventListener('click', async function () {
    var productId = this.dataset.productId;
    if (!productId) return;
    await prebit.cart.add({ productId: productId, quantity: 1 });
    prebit.cart.open();
  });
</script>

<schema>
{
  "schema": [
    { "id": "heading",         "label": "Heading",          "type": "text",     "default": "Welcome to our store" },
    { "id": "subtext",         "label": "Sub-text",         "type": "textarea", "default": ""                     },
    { "id": "buttonText",      "label": "Button text",      "type": "text",     "default": "Shop Now"             },
    { "id": "bgColor",         "label": "Background color", "type": "color",    "default": "#ffffff"              },
    { "id": "featuredProduct", "label": "Featured product", "type": "product"                                     }
  ],
  "blocks": []
}
</schema>
```

### Featured product slider with a collection picker

> This JS-fetch version exists to demonstrate `prebit.collections.get()`. For an actual
> featured-collection slider, prefer the server-rendered `{{#collection.products}}` pattern
> from the Collection picker section above — same data, faster, SEO-friendly, no fetch at all.

```html
<template>
  <section class="product-slider" data-col="{{settings.collection}}" data-limit="{{settings.limit}}">
    <div class="slider-head">
      <h3>{{settings.heading}}</h3>
      {{#settings.show_link}}<a href="{{settings.link_url}}">View All</a>{{/settings.show_link}}
    </div>
    <div class="slider-track"></div>
  </section>
</template>

<style>
  .slider-track { display: flex; overflow-x: auto; gap: 12px; padding-bottom: 8px; }
  .slide { flex: 0 0 220px; }
  .slide img { width: 100%; aspect-ratio: 3/4; object-fit: cover; }
</style>

<script>
  var slider = document.currentScript.closest('[data-section]').querySelector('.product-slider');
  var colId = slider.dataset.col;
  var limit = parseInt(slider.dataset.limit) || 8;

  if (colId) {
    // prebit.collections.get() returns RAW field names (name/imageUrl), not
    // the friendly title/image {{collection.products}} uses in <template>.
    prebit.collections.get(colId).then(function (col) {
      var products = (col ? col.products : []).slice(0, limit);
      slider.querySelector('.slider-track').innerHTML = products.map(function (p) {
        return '<div class="slide">' +
          '<a href="/product/' + p.slug + '"><img src="' + p.imageUrl + '" alt="' + p.name + '"></a>' +
          '<p><strong>' + p.name + '</strong></p>' +
          '<p>₹' + p.price + '</p>' +
          '<button onclick="prebit.cart.add({productId:\'' + p.id + '\',quantity:1}).then(function(){prebit.cart.open();})">Add to Cart</button>' +
          '</div>';
      }).join('');
    });
  }
</script>

<schema>
{
  "schema": [
    { "id": "heading",    "label": "Section heading",    "type": "text",       "default": "Trending Now"  },
    { "id": "collection", "label": "Featured collection","type": "collection"                              },
    { "id": "limit",      "label": "Products to show",   "type": "range",      "default": 8, "min": 2, "max": 20, "step": 1 },
    { "id": "show_link",  "label": "Show view-all link", "type": "checkbox",   "default": true            },
    { "id": "link_url",   "label": "View all URL",       "type": "url"                                    }
  ],
  "blocks": []
}
</schema>
```
