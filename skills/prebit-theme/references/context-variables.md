<!-- Copied from https://admin.prebit.in/docs/editor-context-variables.md by scripts/sync-references.mjs. -->

# Context Variables

*Every section template renders against one data context object. Here's the complete reference for every variable available in {{ … }} tags, and which ones are real per-visitor data versus static placeholders.*

> **Warning:** `customer` below is **always an empty placeholder** — `{{#customer.isLoggedIn}}` never renders true, regardless of the real visitor, because there is no login/signup flow yet. `cart` is real, but only on the cart page itself (see the `cart` section below) — everywhere else it's also an empty placeholder. Don't build login-gated UI on the template context at all, and don't rely on `{{ cart.itemCount }}` for a header badge — fetch it client-side instead (`prebit.cart.get()`, `prebit.customer.isLoggedIn`) — see the Prebit SDK docs.

## store.*

| Variable | Type | Example value |
| --- | --- | --- |
| `{{ store.name }}` | string | My Store |
| `{{ store.url }}` | string | https://mystore.com |
| `{{ store.logoUrl }}` | string | https://cdn.prebit.in/logo.png |
| `{{ store.currency }}` | string | INR (always INR today) |
| `{{ store.domain }}` | string | mystore |

> **Note:** `store.url` is the full address of the store on the domain the shopper is visiting (`https://mystore.com` or `https://mystore.prebit.store`), with no trailing slash. Use it bare for the home link (`href="{{ store.url }}"`) or joined with a path (`{{ store.url }}/cart`). Plain root-relative links like `href="/cart"` work too. `store.name` is set on every page.

---

## settings.*

Values from the section's own schema fields. The key is the field's `id`. If the store owner hasn't saved a value, the `default` from the schema is used.

```html
<!-- For a schema field with id="heading" -->
<h1>{{ settings.heading }}</h1>

<!-- For a color field with id="bgColor" -->
<div style="background: {{ settings.bgColor }}">…</div>

<!-- For a range field with id="columns" -->
<div class="grid" style="grid-template-columns: repeat({{ settings.columns }}, 1fr)">…</div>
```

---

## blocks

Ordered sub-items within a section. Loop over them to render a dynamically-controlled list of items (slides, tabs, FAQ rows…). Each block's own settings live under `settings.*`, scoped to that block.

```html
{{#blocks}}
<div class="slide" data-type="{{ type }}">
  <h3>{{ settings.title }}</h3>
  <p>{{ settings.body }}</p>
  {{#settings.imageUrl}}
  <img src="{{ settings.imageUrl }}" alt="{{ settings.title }}">
  {{/settings.imageUrl}}
</div>
{{/blocks}}
```

> **Note:** A block with its own `collection`/`product` picker field also exposes `{{ collection }}` / `{{ picked.<fieldId> }}` scoped to that block — see Sections & Schema for the full picker-resolution behaviour, including the parent-scope fallback when a block hasn't picked anything yet.

---

## products

The store's products (capped at 50 per loop unless the section opts into pagination).

| Field | Type | Notes |
| --- | --- | --- |
| `product.id` | string | Product id |
| `product.title` | string | Product name |
| `product.url` | string | Full path to the product detail page |
| `product.image` | string | Primary image URL |
| `product.imageWidth` | number | Real intrinsic pixel width of product.image — "" when unknown (a legacy product uploaded before this existed). Bind it to <Image>'s own width attribute for CLS protection — see the Warning below. |
| `product.imageHeight` | number | Same as imageWidth, for height. |
| `product.price` | number | Raw number, e.g. 1299 — not pre-formatted. Prefix a currency symbol yourself. |
| `product.compareAtPrice` | number | Raw original price (0 if not on sale) |
| `product.onSale` | boolean | The merchant's own on-sale flag — not derived from comparing price/compareAtPrice |
| `product.vendor` | string | Vendor / brand name |
| `product.type` | string | Shopify-style free-text category (e.g. "Shirts") — empty string if never set. Use for conditional rendering by product type. |
| `product.available` | boolean | False when the product tracks inventory and it (or every variant) is out of stock |
| `product.handle` | string | URL-safe slug — note the field is called handle, not slug |
| `product.discountPercent` | number | Whole-number % saved from compareAtPrice to price, e.g. 54. 0 when there's no saving — test it with (gt discountPercent 0) |
| `product.collections` | array | The active collections this product is in: [{ id, handle, title, url }] — Shopify's product.collections |
| `product.collectionHandles` | array | The same collections' handles as plain strings, for (includes collectionHandles "summer-sale") |
| `product.offers` | array | Live bundle offers this product qualifies for and gains from, best first: [{ id, type: "bundle", label, quantity, price, perUnitPrice, collection: { handle, title, url } \| null }]. label is e.g. "Any 4 for ₹1499"; perUnitPrice is price ÷ quantity (374.75) |
| `product.hasOffer` | boolean | True when offers isn't empty |

> **Warning:** `price`/`compareAtPrice` are **raw numbers**, not pre-formatted currency strings. Format them with `{{ formatCurrency price currencyCode theme.currencyFormat }}` (see Template syntax → Functions).

> **Note:** `collections`, `offers` and `discountPercent` are on every product card: product grids, collection pages and recommended products. An offer is left out for a product whose `quantity` units already cost no more than the bundle price, because the bundle can't lower its price. `perUnitPrice` is exact when the shopper buys the bundle's quantity of this one product; in a mixed bundle the saving is shared by price, so word it "as low as". Collection and offer changes can take up to a minute to show on the storefront.

```html
{{#products}}
<div class="product">
  <Image src="{{ image }}" alt="{{ title }}" width="{{ imageWidth }}" height="{{ imageHeight }}">
  <h3><a href="{{ url }}">{{ title }}</a></h3>
  {{#onSale}}<s>₹{{ compareAtPrice }}</s>{{/onSale}}
  <strong>₹{{ price }}</strong>
</div>
{{/products}}
```

> **Tip:** Binding `width`/`height` like this is what actually prevents layout shift (CLS) as the image loads — the browser reserves the box up front instead of the page jumping once the image arrives. It's optional (the page still renders fine without it), but recommended on every product image a theme renders. When a value is unknown, the attribute renders as an empty string (`width=""`) — harmless, but doesn't protect against shift for that one image.

---

## product

**Product detail page only** (`/product/[slug]`) — the real product being viewed, fully server-rendered. No fetch needed for any of these fields on first paint.

| Field | Type | Notes |
| --- | --- | --- |
| `product.id` | string | Product id |
| `product.title` | string | Product name |
| `product.url` | string | Full path to this product's own page |
| `product.image` | string | Primary image URL |
| `product.imageWidth` | number | Real intrinsic pixel width of product.image — "" when unknown. See the Warning below. |
| `product.imageHeight` | number | Same as imageWidth, for height. |
| `product.media` | array | [{ url, type: "image" \| "video" }] — deduped gallery (cover image + extra media). The only gallery field — there's no separate flat images[] array. |
| `product.price` | number | Raw number — prefix a currency symbol yourself |
| `product.compareAtPrice` | number | Raw original price (0 if not on sale) |
| `product.onSale` | boolean |  |
| `product.vendor` | string |  |
| `product.type` | string | Same as products list above — Shopify-style free-text category, empty string if never set |
| `product.available` | boolean | Computed from real stock here (unlike the products list above) — false only when the product tracks inventory and both it and every variant are out of stock |
| `product.handle` | string | URL-safe slug |
| `product.description` | string | HTML |
| `product.tags` | string[] |  |
| `product.options` | array | [{ name, values: string[] }] — one entry per option (e.g. Size, Color) |
| `product.variants` | array | [{ id, optionValues: string[], price, compareAtPrice, available, stock, sku, image, unitsPerPack, isPack, pricePerUnit }] — optionValues lines up positionally with options[].name. unitsPerPack/isPack/pricePerUnit describe pack sizes (see the Note below) |
| `product.faqs` | array | [{ question, answer }] |
| `product.metafields` | array | Category details: [{ key, name, values: string[] }] (Size, Fabric…). Loop it with {{#product.metafields}}. The store's own fields are product.metafields.custom — see Product metafields below. |

### Product metafields

Fields the merchant defines in **Settings → Custom data** (fabric care, a size chart, a designer…) are on `product.metafields.custom.<key>` — Shopify's syntax. Only fields with **Storefront access** on are here, and only when the product has a value, so wrap them in `{{#if}}`. Each one prints as its value; `.value` gives the raw value (the referenced product, collection, page, blog post or metaobject entry, or the items of a list), `.type` its type and `.list` whether it's a list.

```html
{{#if product.metafields.custom.fabric_care}}
  <p class="care">{{ product.metafields.custom.fabric_care }}</p>
{{/if}}

<!-- Rich text: triple braces (it's sanitized for you) -->
{{{ product.metafields.custom.size_chart }}}

<!-- A product reference: title, url, image, price, priceFormatted -->
{{#if product.metafields.custom.pair_with}}
  <a href="{{ product.metafields.custom.pair_with.value.url }}">
    Pairs with {{ product.metafields.custom.pair_with.value.title }}
  </a>
{{/if}}

<!-- A list: loop .value -->
{{#product.metafields.custom.looks.value}}
  <a href="{{url}}">{{title}}</a>
{{/product.metafields.custom.looks.value}}

<!-- True or false: test .value (the field itself is always truthy when set) -->
{{#if product.metafields.custom.is_new.value}}<span class="badge">New</span>{{/if}}
```

| Type | .value | Prints as |
| --- | --- | --- |
| Text, number, date, colour, URL, email, choice | the value | the value |
| Rich text | sanitized HTML | HTML — use {{{ }}} |
| True or false | true / false | true / false |
| Money | { amount, currencyCode } | formatted, e.g. ₹1,499.00 |
| Rating | { value, scaleMin, scaleMax } | the rating |
| Weight, volume, dimension | { value, unit } | e.g. 250 g |
| Link | { url, text } | its text |
| Image, video, file | { url, type } | its url |
| Product | { id, title, handle, url, image, price, compareAtPrice, priceFormatted } | its title |
| Product variant | { id, title, sku, url, image, price, priceFormatted, product: { title, handle } } | product – variant |
| Collection, page, blog post | { id, title, handle, url, image } | its title |
| Metaobject | the entry's fields, plus handle and type | its first text field |
| Any list | an array of the above | items joined with ", " |

> **Note:** References only point at things a shopper can see: a draft or archived product, an unpublished blog post or a draft entry is left out (and a field with nothing left isn't set). Product grids don't carry these fields yet — only the product page does.

**Variants and collections** have their own fields the same way: each variant in `product.variants` (and `product.selectedVariant`) has `metafields.custom.<key>`, and on a collection page so does `collection`.

```html
<!-- A size chart from each variant's own field -->
{{#product.variants}}
  <tr><td>{{ optionValues }}</td><td>{{ metafields.custom.chest_size }}</td></tr>
{{/product.variants}}

<!-- The selected variant's field -->
{{ product.selectedVariant.metafields.custom.shade_code }}

<!-- On a collection page -->
{{#if collection.metafields.custom.banner_text}}
  <p class="banner">{{ collection.metafields.custom.banner_text }}</p>
{{/if}}
```

> **Note:** **Pack sizes.** A merchant can sell the same item as "Pack of 2" / "Pack of 3" at a pack price. These show up as *ordinary variants* of an extra option (usually named `Pack`, values like `Single`, `Pack of 2`), so your existing variant picker already works. Three fields let you treat them specially: `variant.unitsPerPack` (`1` for a normal variant, `N` for a pack of N), `variant.isPack` (boolean) and `variant.pricePerUnit` (price ÷ unitsPerPack, 2 decimals — for "₹500 each" lines). A pack's `compareAtPrice` is N × the single's price, so the usual `{{#onSale}}` crossed-out price works. A pack shares stock with its single, so its `stock`/`available` say how many *packs* can still be sold — the cart and checkout need no special handling.

> **Note:** `variants`/`options` are also embedded as a plain JS global, `window.__PREBIT_PRODUCT__` (identical object) — read that directly in a `<script>` block for a variant picker instead of calling `prebit.products.get()`; it's synchronous, no fetch, no `window.prebit` dependency. See `vsthreads/product-page.bit`'s `findVariant()`/`init()` for the reference implementation — it also defensively falls back to `prebit.products.get()`'s raw field names (`discountedPrice`/`stock`, not `compareAtPrice`/`available`) for contexts that don't set `window.__PREBIT_PRODUCT__`, like the editor preview.

---

## collection

The first store collection by default — or, inside a section with a `collection` schema field, the store owner's picked collection (see Sections & Schema for exactly how that resolution works).

| Field | Type | Notes |
| --- | --- | --- |
| `collection.id` | string |  |
| `collection.title` | string |  |
| `collection.image` | string | Collection image URL |
| `collection.url` | string |  |
| `collection.productCount` | number |  |
| `collection.products` | array | Same shape as products above |

---

## collections

Array of all collections.

| Field | Type | Notes |
| --- | --- | --- |
| `collections[].id` | string |  |
| `collections[].title` | string |  |
| `collections[].image` | string | Cover image URL |
| `collections[].url` | string |  |
| `collections[].productCount` | number |  |

---

## menus

The store's navigation menus, managed in the dashboard under `Menus`. Every item already has a real, ready-to-use `url` — links to collections/products/pages are resolved server-side, so templates never need to know about ids or page keys. Look a menu up by its `handle` (e.g. `"main-menu"`, shown under the Title field in the editor).

| Field | Type | Notes |
| --- | --- | --- |
| `menus[].handle` | string | e.g. "main-menu", "footer" |
| `menus[].title` | string | The merchant-facing menu name |
| `menus[].items[].label` | string |  |
| `menus[].items[].url` | string | Root-relative, e.g. /collections/sale |
| `menus[].items[].children` | array | Same shape, nested up to 3 levels deep |

```handlebars
{{#with (findMenu menus "main-menu")}}
  <nav>
    {{#each items}}
      <a href="{{ url }}">{{ label }}</a>
      {{#if children.length}}
        <ul>
          {{#each children}}
            <li><a href="{{ url }}">{{ label }}</a></li>
          {{/each}}
        </ul>
      {{/if}}
    {{/each}}
  </nav>
{{/with}}
```

> **Note:** A menu with no items renders an empty `items` array — check `{{#if items.length}}` before assuming a header/footer menu has content, since a fresh store has no menus until the merchant creates one.

---

## cart

**Real on the cart page only** (`/cart`) — the visitor's actual cart, server-rendered from their cart cookie. On every other page it's still the empty placeholder below.

| Field | Type | Notes |
| --- | --- | --- |
| `cart.items` | array | On the cart page: real line items, each {id, productId, variantId, title, image, price, compareAtPrice, bundlePrice, quantity, exists, inStock}. Elsewhere: always [] |
| `item.bundlePrice` | number \| null | Per-unit price with a bundle offer (e.g. any 3 for ₹1200), null when the line isn't in a bundle. Show price struck through next to it |
| `cart.total` | number | On the cart page: real subtotal at full price. Elsewhere: always 0 |
| `cart.itemCount` | number | On the cart page: real count. Elsewhere: always 0 |
| `cart.bundle` | object \| null | The bundle offer the cart qualifies for: {label, savings} (e.g. "Any 3 for ₹1200", 447). null when none |
| `cart.bundleProgress` | object \| null | Nudge towards the next bundle: {label, needed, collectionTitle, collectionUrl} — e.g. "Add 1 more from Summer Tees to get any 3 for ₹1200". null when the cart isn't short of one |
| `cart.offers` | array | Other automatic offers that apply whichever way the buyer pays: [{title, amount}] |
| `cart.freeShipping` | boolean | An automatic free-shipping offer applies |
| `cart.prepaidSavings` | number | Extra saved by paying online (a prepaid-only offer) — e.g. "Pay online and save ₹50 more". 0 when none |
| `cart.totalDiscount` | number | Bundle savings + offers |
| `cart.finalTotal` | number | cart.total − cart.totalDiscount, before shipping and tax. Checkout recomputes it |

> **Note:** These come from `prebit.cart.get()` too, so a cart drawer stays current after every quantity change. Offers that depend on who the buyer is (new customers only, first order) and coupon codes are only decided at checkout, so they never show here.

> **Note:** Quantity/remove buttons still need the SDK regardless of page — mutating the cart only makes sense client-side. Use `{{cart.items}}` for the cart page's initial paint, then `prebit.cart.update()`/`.remove()` for the buttons.

For a header cart-count badge (every other page), fetch it client-side and update the DOM yourself — the header renders once per page load and must update without a reload:

**theme/theme.global.js**

```javascript
if (window.prebit) {
  function syncCartBadge() {
    prebit.cart.get().then(function (cart) {
      document.querySelectorAll('[data-cart-count]').forEach(function (el) {
        el.textContent = cart.itemCount;
      });
    });
  }
  syncCartBadge();
  prebit.events.on('cart:updated', syncCartBadge);
}
```

---

## customer

| Field | Type | Notes |
| --- | --- | --- |
| `customer.isLoggedIn` | boolean | Always false — see the warning above |
| `customer.name` | string | Always "" — see the warning above |
| `customer.email` | string | Always "" — see the warning above |

For real login-gated UI, check it client-side:

```javascript
if (window.prebit && prebit.customer.isLoggedIn) {
  var section = document.currentScript.closest('[data-section]');
  prebit.customer.get().then(function (c) {
    section.querySelector('.account-name').textContent = c ? c.name : '';
  });
}
```

---

## assets

Files from your `assets/` folder. Read them with the `asset_url` function, by the filename you see in the folder; each entry also has `name` and `contentType`.

```html
<!-- File uploaded as "logo.svg" -->
<img src="{{ asset_url assets "logo.svg" }}" alt="{{ store.name }}">

<!-- File uploaded as "banner-bg.jpg" -->
<div style="background-image: url('{{ asset_url assets "banner-bg.jpg" }}')"></div>
```

---

## content_for_blocks, theme_block and block

Used with [theme blocks](https://admin.prebit.in/code-editor-docs/theme-blocks). In a section or a theme block, `{{{ content_for_blocks }}}` is the rendered markup of its theme-block children; `{{{ theme_block }}}` inside `{{#blocks}}` is one item's rendered markup. Inside a theme block, `block.id` and `block.type` identify it and `settings` is its own settings, not the section's.

---

## theme.*

### Global fonts

The store's font family names, chosen in the visual builder. Use them as CSS variable fallbacks or directly in style attributes.

| Variable | CSS variable |
| --- | --- |
| `{{ theme.headingFont }}` | `var(--font-heading)` |
| `{{ theme.bodyFont }}` | `var(--font-body)` |
| `{{ theme.subheadingFont }}` | `var(--font-subheading)` |
| `{{ theme.accentFont }}` | `var(--font-accent)` |

### theme.settings.*

Global design tokens from `theme/settings.schema.json`. The key is the field's `id`. These are also available as CSS custom properties (see [Theme Variables](https://admin.prebit.in/code-editor-docs/theme-variables)).

```html
<!-- In a template -->
<div style="color: {{ theme.settings.primaryColor }}; border-radius: {{ theme.settings.radius }}px">

<!-- The same values as CSS variables (preferred) -->
<div style="color: var(--primary-color); border-radius: var(--radius)">
  …
</div>
```

---

## Collection pages get more

On an actual collection page (not just a section that loops a picked collection), the template additionally receives pagination (`paginate`) and facet/filter data (`collection.filters`, `collection.sort_options`) — see the [Collection Pages](https://admin.prebit.in/code-editor-docs/prebit-sdk/collection-pages) doc for the full shape and the progressive-enhancement data attributes that drive filtering/sorting/infinite-scroll.
