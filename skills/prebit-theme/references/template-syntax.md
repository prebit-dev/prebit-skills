<!-- Copied from https://admin.prebit.in/docs/editor-template-syntax.md by scripts/sync-references.mjs. -->

# Template Syntax

*All section templates compile with Handlebars. Handlebars is a superset of Mustache — the same {{ tag }} syntax for interpolation, loops, and partials — plus explicit parameters for partials. No executable code lives in a template.*

## Variables

Double curly braces output the value of a variable. HTML special characters are escaped by default.

```html
<!-- Escaped (safe) output -->
<h1>{{ settings.heading }}</h1>
<p>{{ store.name }}</p>
<span>{{ price }}</span>

<!-- Unescaped HTML — use only when you trust the content -->
{{{ settings.richTextContent }}}
```

### Dotted paths

Access nested properties with dot notation:

```html
{{ store.name }}
{{ store.currency }}
{{ theme.headingFont }}
{{ theme.settings.primaryColor }}
{{ settings.heading }}
```

---

## Comments

Use `{{!-- ... --}}` for a comment that never reaches the compiled output — not even as inert text, it's stripped entirely before render. This works anywhere a `.bit` file is compiled: section `<template>` bodies and `theme.bit` alike.

```html
{{!-- TODO: replace this placeholder image once the real asset is uploaded --}}
<img src="{{ settings.image.url }}" alt="">
```

> **Warning:** Always use the double-dash form, `{{!-- --}}`, not the bare `{{! }}` short form — the short form ends at the first `}}` it finds, so a comment that mentions `{{ }}` syntax (e.g. documenting a placeholder pattern, or describing another tag) silently truncates and leaves garbage text in the output. `{{!-- --}}` has no such limit — anything between its delimiters, including literal `{{`/`}}` characters, is never parsed.

> **Note:** A plain HTML `<!-- comment -->` is **not** a safe substitute — Handlebars compiles the whole file as text first, before the browser ever sees it as HTML, so any `{{ }}` inside an HTML comment still gets parsed (and breaks the compile if it's not valid Handlebars). Use `{{!-- --}}` for anything you want truly ignored.

## Sections (loops & conditionals)

A `{{#name}}` tag opens a block. It does two things depending on the value:

| Value type | Behaviour |
| --- | --- |
| Array | Loops over each item; context inside is the item |
| Object (truthy) | Renders the block once |
| false / null / empty string | Skips the block (falsy conditional) |

### Loop over products

```html
<div class="product-grid">
  {{#products}}
  <a href="{{ url }}" class="product-card">
    <img src="{{ image }}" alt="{{ title }}">
    <h3>{{ title }}</h3>
    <p>{{ price }}</p>
    {{#onSale}}
    <span class="badge-sale">Sale</span>
    {{/onSale}}
  </a>
  {{/products}}
</div>
```

> **Note:** Inside a loop block, property names resolve directly against the current item (no prefix needed). To reach a variable from the *outer* scope while inside a loop (e.g. the section's own `settings` while looping `products`), Handlebars looks up the parent context automatically — this codebase enables that compatibility mode globally (see the Warning below), so `{{ settings.showVendor }}` works unmodified inside `{{#products}}…{{/products}}`.

### Truthy conditional

```html
{{#settings.showBadge}}
  <span class="badge">{{ settings.badgeText }}</span>
{{/settings.showBadge}}
```

### Inverted section (falsy / "else")

`{{^name}}` renders when the value is falsy or an empty array — the standard way to write an "else" branch for a `{{#name}}` block:

```html
{{#settings.logo_url}}
  <img src="{{ settings.logo_url }}" alt="{{ store.name }}">
{{/settings.logo_url}}
{{^settings.logo_url}}
  <strong>{{ store.name }}</strong>
{{/settings.logo_url}}

{{^products}}
  <p>No products found.</p>
{{/products}}
```

---

## Functions

Functions take space-separated arguments: `{{ formatCurrency price currencyCode }}`. Use one as a condition by wrapping it in parentheses, `{{#if (gt price 1000)}}…{{else}}…{{/if}}`, and nest them the same way: `{{ round (divided_by 1499 4) }}`. Every function is safe on missing data — it returns an empty or zero value instead of failing the page. A name not in this list is an error in `prebit theme check`.

| Function | Example | Notes |
| --- | --- | --- |
| `formatCurrency amount code [format]` | `{{ formatCurrency price currencyCode theme.currencyFormat }}` | ₹1,499.00. format: "symbol" (default), "code" (INR 1,499.00), "rs" (Rs. 1,499.00) or "whole" (₹1,499 — no decimals, rounded; good for product cards) |
| `eq / ne a b` | `{{#if (eq type "Shirts")}}` | Equal / not equal |
| `gt / gte / lt / lte a b` | `{{#if (gt price 1000)}}` | Number comparisons |
| `and / or …values, not value` | `{{#if (and onSale (not available))}}` | Boolean logic |
| `includes list value` | `{{#if (includes collectionHandles "summer-sale")}}` | Is the value in the list (or the text in a string)? Shopify's contains |
| `size value` | `{{#if (gt (size images) 1)}}` | Length of a list or string; 0 for anything else |
| `plus / minus / times a b` | `{{ minus compareAtPrice price }}` | Arithmetic. Non-numbers count as 0 |
| `divided_by a b` | `{{ divided_by 1499 4 }}` | 374.75 — real division, never whole-number; dividing by 0 gives 0 |
| `round value [digits]` | `{{ round 374.75 }}` | 375. digits defaults to 0 |
| `percentOff price compareAtPrice` | `{{ percentOff price compareAtPrice }}% OFF` | Whole-number % saved; 0 when there's no saving. Product cards also have it ready-made as discountPercent |
| `default value fallback` | `{{ default settings.title "Shop" }}` | fallback when value is empty, null or missing |
| `truncate text length` | `{{ truncate title 40 }}` | Adds … when cut |
| `upper / lower text` | `{{ upper label }}` | Change case |
| `pluralize count one many` | `{{ pluralize cart.itemCount "item" "items" }}` | Picks the word |
| `date value format` | `{{ date someDate "DD/MM/YYYY" }}` | Tokens YYYY MM DD HH mm |
| `findMenu menus handle` | `{{#with (findMenu menus "main-menu")}}` | A menu by its handle |
| `t translations key` | `{{ t translations "cart.title" }}` | Translated text; the key itself when missing |
| `asset_url assets name` | `{{ asset_url assets "logo.svg" }}` | URL of an uploaded asset (see Assets) |

### Example: an offer card

```html
{{#products}}
<article class="card">
  {{#offers}}<span class="badge">{{ upper label }}</span>{{/offers}}
  <p>
    <strong>{{ formatCurrency price currencyCode }}</strong>
    {{#if (gt discountPercent 0)}}
      <s>{{ formatCurrency compareAtPrice currencyCode }}</s> {{ discountPercent }}% OFF
    {{/if}}
  </p>
  {{#offers}}<p>As low as {{ formatCurrency (round perUnitPrice) currencyCode }} each</p>{{/offers}}
</article>
{{/products}}
```

> **Note:** Inside `{{#offers}}` the current item is the offer, so `currencyCode` is looked up from the product around it. See Context variables for `offers`, `collections` and `discountPercent`.

---

## Partials (snippets)

Include a snippet file with `{{> snippet-name }}`. By default the snippet receives the current context, so all variables that are in scope at the call site are available inside it. See the [Snippets](https://admin.prebit.in/code-editor-docs/snippets) page for passing explicit parameters instead of relying on ambient context.

```html
{{#products}}
  {{> product-card }}
{{/products}}

<!-- Partials can include other partials -->
{{> page-header }}
```

> **Warning:** The renderer caps partial calls at **30 total** across a single render to prevent infinite recursion. A snippet that includes itself, or a cycle A → B → A, throws a template error visible as a red overlay in the preview.

### Snippet receives full context

**snippets/product-card.html**

```html
<a href="{{ url }}" class="card">
  <img src="{{ image }}" alt="{{ title }}">
  <div class="card-body">
    <h3>{{ title }}</h3>
    <div class="price-row">
      {{#onSale}}<s>{{ compareAtPrice }}</s>{{/onSale}}
      <strong>{{ price }}</strong>
    </div>
    <span class="vendor">{{ vendor }}</span>
  </div>
</a>
```

---

## Comments

```html
{{! This is a template comment — not rendered, not visible in source }}
```

---

## Optimized images

Instead of the plain HTML `<img>` tag, use `<Image />` for any image uploaded to the store (product photos, collection images, anything from the media library). The renderer turns it into an `<img>` with a `srcset`, so a phone downloads a small file and a wide screen downloads a large one, instead of everyone downloading the original.

```html
<!-- Use the Image component for uploaded images -->
<Image src="{{ image }}" alt="{{ title }}" sizes="(min-width: 1024px) 25vw, 50vw" />

<!-- It is rendered as: -->
<img src="…/media/7f21fa38a8ca0c4e-1672.webp"
     srcset="…-160.webp 160w, …-320.webp 320w, …-480.webp 480w, …-640.webp 640w,
             …-960.webp 960w, …-1280.webp 1280w, …-1600.webp 1600w, …-1672.webp 1672w"
     sizes="(min-width: 1024px) 25vw, 50vw" loading="lazy" decoding="async" alt="…" />
```

### Where the sizes come from

Every image uploaded to the store is saved at several widths: 160, 320, 480, 640, 960, 1280, 1600 and 2000 pixels, but only the ones narrower than the original, plus the original itself. The number at the end of an uploaded image's file name is its width, which is why `…-1672.webp` is the full-size file. `<Image />` lists exactly the widths that exist for that image and never asks for a larger one than was uploaded.

> **Tip:** **Always give it a `sizes` that matches your layout.** It tells the browser how wide the image will be on screen, and the browser picks the smallest file that is still sharp. Without it the default is `100vw` (the full width of the screen), which is safe but downloads more than a small card needs. A product grid that shows two cards across on a phone and four on a desktop would use `sizes="(min-width: 1024px) 25vw, 50vw"`.

> **Note:** If the `src` is not an uploaded image (a stock photo, an image on another website, a file from `assets/`), `<Image />` gives you a normal `<img>` with no `srcset`; it does not guess file names. You can also write your own `srcset` and it is kept as written.

> **Tip:** `loading="lazy"` and `decoding="async"` are added when you don't write them. Put `loading="eager"` on a hero or other above-the-fold image so it isn't held back.

> **Tip:** Any other attribute you write, including `width` and `height`, passes through untouched. Product context exposes real, per-image `imageWidth`/`imageHeight` fields (see Context Variables) specifically so you can bind them here: the browser reserves the image's box before it loads, which is what actually prevents layout shift (CLS) as the page paints, the same technique Shopify's own `image_tag` filter uses by default. This is optional (the page still renders fine without it) but recommended on every product image a theme renders.

---

## Editor checks (what's actually live)

Inside any section's `.bit` file (or a snippet), the editor runs:

Dynamic-image warning

Flags a raw <img src="{{var}}"> tag (a binding inside the src attribute) with a warning recommending <Image /> instead — checked on every keystroke for HTML files.

Prebit SDK completion (JS files)

Inside a section's <script> block, prebit.* calls get full TypeScript-style autocomplete and signature help (cart, products, collections, customer, events, page, router, theme) — powered by a bundled .d.ts, not a live network call.

CSS validation disabled

Monaco's built-in CSS linter is turned off for section <style> blocks, since standard CSS validation doesn't understand this engine's @import "./local.css" syntax and would otherwise flag valid imports as errors.

> **Note:** There is currently no live autocomplete or "unknown variable"/"unknown partial" linting for `{{ }}` tags themselves inside the HTML template — type variable paths and partial names carefully and check the live preview. Template syntax errors (an unclosed `{{#section}}`, a stray brace) surface as a red error overlay in the preview rather than an inline editor squiggle.
