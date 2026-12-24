<!-- Copied from https://admin.prebit.in/docs/editor-examples.md by scripts/sync-references.mjs. -->

# Code Examples

*Ready-to-use section recipes. Copy each block below into the matching <template>/<style>/<script>/<schema> block of your section's .bit file, save, and preview instantly.*

> **Note:** Examples that use Tailwind classes assume you have the Tailwind CDN loaded in `theme.bit`. Copy the snippet below once and all examples will work.

**theme/theme.bit**

```html
<!-- inside <head>, alongside {{{ theme_styles }}} -->
<script src="https://cdn.tailwindcss.com"></script>
<script>
  tailwind.config = {
    prefix: 'tw-',
    // preflight is a GLOBAL CSS reset — disable it so it doesn't restyle
    // your native sections / page chrome (everything outside this section's
    // own scoped CSS, which is already isolated regardless of preflight).
    corePlugins: { preflight: false },
    theme: {
      extend: {
        colors: {
          border:      'var(--border, #e5e7eb)',
          foreground:  'var(--foreground, #000000)',
          background:  'var(--background, #ffffff)',
        }
      }
    }
  }
</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Figtree:ital,wght@0,300..900;1,300..900&display=swap" rel="stylesheet">
```

---

## Hero Banner

Full-width hero with background image, headline, and CTA. All text and colors controlled by schema settings.

### Schema

```json
{
  "schema": [
    { "type": "image_picker", "id": "bgImage",      "label": "Background image" },
    { "type": "color",        "id": "bgOverlay",    "label": "Overlay color",   "default": "#00000066" },
    { "type": "text",         "id": "heading",      "label": "Heading",         "default": "Welcome to our store" },
    { "type": "textarea",     "id": "subheading",   "label": "Subheading",      "default": "Discover our collection" },
    { "type": "color",        "id": "textColor",    "label": "Text color",      "default": "#ffffff" },
    { "type": "text",         "id": "ctaLabel",     "label": "Button label",    "default": "Shop now" },
    { "type": "url",          "id": "ctaUrl",       "label": "Button link",     "default": "" },
    { "type": "color",        "id": "ctaBg",        "label": "Button color",    "default": "#ffffff" },
    { "type": "color",        "id": "ctaTextColor", "label": "Button text",     "default": "#111827" }
  ],
  "blocks": []
}
```

### HTML

```html
<section class="hero">
  {{#settings.bgImage}}
  <div class="hero-bg" style="background-image: url('{{ settings.bgImage }}')">
    <div class="hero-overlay" style="background: {{ settings.bgOverlay }}"></div>
  </div>
  {{/settings.bgImage}}
  <div class="hero-content" style="color: {{ settings.textColor }}">
    <h1 class="hero-heading">{{ settings.heading }}</h1>
    {{#settings.subheading}}
    <p class="hero-sub">{{ settings.subheading }}</p>
    {{/settings.subheading}}
    {{#settings.ctaUrl}}
    <a href="{{ settings.ctaUrl }}" class="hero-cta"
       style="background: {{ settings.ctaBg }}; color: {{ settings.ctaTextColor }}">
      {{ settings.ctaLabel }}
    </a>
    {{/settings.ctaUrl}}
  </div>
</section>
```

### CSS

```css
.hero { position: relative; min-height: 60vh; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.hero-bg { position: absolute; inset: 0; background-size: cover; background-position: center; }
.hero-overlay { position: absolute; inset: 0; }
.hero-content { position: relative; z-index: 1; text-align: center; padding: 3rem 1.5rem; max-width: 700px; }
.hero-heading { font-size: clamp(2rem, 5vw, 4rem); font-weight: 700; font-family: var(--font-heading, sans-serif); line-height: 1.1; margin-bottom: 1rem; }
.hero-sub { font-size: 1.125rem; opacity: 0.9; margin-bottom: 2rem; line-height: 1.6; }
.hero-cta { display: inline-block; padding: 0.875rem 2rem; border-radius: 8px; font-weight: 600; text-decoration: none; font-size: 1rem; transition: opacity 0.2s; }
.hero-cta:hover { opacity: 0.88; }
```

---

## Featured Products

A product grid with configurable columns and sale badges.

### Schema

```json
{
  "schema": [
    { "type": "text",  "id": "heading",   "label": "Section heading",  "default": "Featured Products" },
    { "type": "color", "id": "bg",        "label": "Background",       "default": "#ffffff" },
    { "type": "range", "id": "columns",   "label": "Columns",          "default": 3, "min": 2, "max": 5, "step": 1 },
    { "type": "color", "id": "saleBadge", "label": "Sale badge color", "default": "#ef4444" }
  ],
  "blocks": []
}
```

### HTML

```html
<section class="featured-products" style="background: {{ settings.bg }}">
  <div class="container">
    <h2 class="section-title">{{ settings.heading }}</h2>
    <div class="product-grid" style="--cols: {{ settings.columns }}">
      {{#products}}
      <a href="{{ url }}" class="product-card">
        <div class="product-image-wrap">
          <img src="{{ image }}" alt="{{ title }}" loading="lazy">
          {{#onSale}}<span class="sale-badge" style="background: {{ settings.saleBadge }}">Sale</span>{{/onSale}}
        </div>
        <div class="product-info">
          <p class="product-vendor">{{ vendor }}</p>
          <h3 class="product-title">{{ title }}</h3>
          <div class="product-price">
            {{#onSale}}<s class="compare-price">{{ compareAtPrice }}</s>{{/onSale}}
            <span class="price">{{ price }}</span>
          </div>
        </div>
      </a>
      {{/products}}
    </div>
  </div>
</section>
```

### CSS

```css
.featured-products { padding: 5rem 0; }
.section-title { text-align: center; font-size: 2rem; font-weight: 700; margin-bottom: 2.5rem; font-family: var(--font-heading, sans-serif); }
.product-grid { display: grid; grid-template-columns: repeat(var(--cols, 3), 1fr); gap: 1.5rem; }
.product-card { text-decoration: none; color: inherit; border-radius: 8px; overflow: hidden; border: 1px solid #f3f4f6; transition: box-shadow 0.2s; }
.product-card:hover { box-shadow: 0 8px 24px rgba(0,0,0,0.08); }
.product-image-wrap { position: relative; aspect-ratio: 1; overflow: hidden; }
.product-image-wrap img { width: 100%; height: 100%; object-fit: cover; }
.sale-badge { position: absolute; top: 8px; left: 8px; color: white; font-size: 0.7rem; font-weight: 700; padding: 2px 8px; border-radius: 999px; }
.product-info { padding: 1rem; }
.product-vendor { font-size: 0.75rem; color: #9ca3af; margin-bottom: 0.25rem; }
.product-title { font-size: 0.95rem; font-weight: 600; margin-bottom: 0.5rem; }
.product-price { display: flex; align-items: center; gap: 0.5rem; font-size: 0.9rem; }
.compare-price { color: #9ca3af; }
.price { font-weight: 700; }
```

---

## Featured Product Slider

Horizontal scrolling product cards with a Quick Add drawer. Matches the `product-slider.liquid` Shopify section exactly. Requires Tailwind CDN in `theme.bit`.

### Schema

```json
{
  "schema": [
    { "type": "text",     "id": "title",          "label": "Heading",            "default": "TRENDING NOW" },
    {
      "type": "select", "id": "aspect_ratio", "label": "Image Aspect Ratio",
      "options": [
        { "value": "square",   "label": "Square (1:1)" },
        { "value": "portrait", "label": "Portrait (3:4)" },
        { "value": "vertical", "label": "Vertical (5:7)" },
        { "value": "tall",     "label": "Tall (2:3)" }
      ],
      "default": "vertical"
    },
    { "type": "checkbox", "id": "show_view_all",  "label": "Show View All",      "default": true },
    { "type": "url",      "id": "view_all_url",   "label": "View All Link" }
  ],
  "blocks": []
}
```

### HTML

```html
<section class="tw-w-full tw-bg-[#fdfdfd] tw-text-black tw-py-10 tw-overflow-hidden">
  <div class="tw-max-w-[1800px] tw-mx-auto tw-px-2 md:tw-px-6">
    <div class="tw-flex tw-items-center tw-justify-between tw-mb-6">
      <h3 class="tw-text-[14px] tw-font-bold font-figtree tw-tracking-tight tw-text-black tw-uppercase">
        {{ settings.title }}
      </h3>
      {{#settings.show_view_all}}
      <a href="{{ settings.view_all_url }}" class="tw-bg-[#e8e0d6] tw-px-4 tw-py-[8px] hover:tw-bg-gray-200 tw-transition-colors tw-no-underline">
        <p class="tw-text-[11px] tw-font-bold tw-tracking-tight tw-leading-tight tw-text-black tw-m-0 font-figtree">VIEW ALL</p>
      </a>
      {{/settings.show_view_all}}
    </div>
  </div>

  <div class="tw-w-full tw-max-w-[1800px] tw-mx-auto tw-px-2 md:tw-px-6">
    <div class="tw-flex tw-overflow-x-auto tw-gap-[2px] tw-pb-4 hide-scrollbar tw-snap-x tw-snap-mandatory tw-pr-6">
      {{#products}}
      <div class="tw-shrink-0 tw-w-[80vw] md:tw-w-[320px] lg:tw-w-[25%] tw-snap-start"
           data-handle="{{ handle }}" data-title="{{ title }}">
        <div class="sw-product-card tw-group">
          <a href="{{ url }}" class="sw-product-img-wrap aspect-{{ settings.aspect_ratio }}">
            {{^available}}<div class="sold-out-badge">Sold Out</div>{{/available}}
            <img src="{{ image }}" alt="{{ title }}" class="tw-absolute tw-inset-0 tw-w-full tw-h-full tw-object-cover" loading="lazy">
          </a>
          <div class="product-info-section">
            <div class="product-details">
              <a href="{{ url }}" class="product-title">{{ title }}</a>
              <div class="price-container">
                {{#onSale}}
                <span class="price-current">{{ price }}</span>
                <span class="price-compare">{{ compareAtPrice }}</span>
                {{/onSale}}
                {{^onSale}}<span class="price-current no-sale">{{ price }}</span>{{/onSale}}
              </div>
            </div>
            {{#available}}
            <div class="tw-flex-shrink-0 tw-px-2">
              <button type="button" class="direct-add-btn" onclick="openQuickAdd(event, this)">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"
                    d="M16.608 9.421V6.906H3.392v8.016c0 .567.224 1.112.624 1.513.4.402.941.627 1.506.627H8.63M8.818 3h2.333c.618 0 1.212.247 1.649.686a2.35 2.35 0 0 1 .683 1.658v1.562H6.486V5.344c0-.622.246-1.218.683-1.658A2.33 2.33 0 0 1 8.82 3"/>
                  <path stroke="currentColor" stroke-linecap="round" stroke-width="1.5" d="M14.608 12.563v5m2.5-2.5h-5"/>
                </svg>
              </button>
            </div>
            {{/available}}
          </div>
        </div>
      </div>
      {{/products}}
    </div>
  </div>
</section>

<!-- Quick Add Drawer -->
<div id="qa-overlay" class="drawer-overlay tw-fixed tw-inset-0 tw-bg-black/20 tw-z-[100]"
     onclick="closeDrawer()"></div>
<div id="qa-drawer"
     class="bottom-drawer tw-fixed tw-bottom-0 tw-left-0 tw-right-0 tw-rounded-t-3xl
            md:tw-bottom-6 md:tw-left-auto md:tw-right-8 md:tw-w-[440px] md:tw-rounded-3xl
            tw-bg-white tw-z-[101] tw-p-8 tw-border tw-border-gray-100
            tw-shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)]">
  <h2 id="qa-title" class="font-geist tw-text-[16px] tw-text-black tw-tracking-tight tw-mb-1"></h2>
  <p  id="qa-price" class="font-geist tw-text-[14px] tw-text-gray-500 tw-mb-6"></p>
  <div id="qa-sizes" class="tw-flex tw-flex-wrap tw-gap-2 tw-mb-8"></div>
  <p id="qa-error" class="tw-text-red-500 tw-text-xs tw-mb-3 tw-hidden">Please select a size.</p>
  <div class="tw-flex tw-gap-3">
    <button class="btn-solid tw-flex-1" onclick="addToCart()">Add to Cart</button>
    <button class="btn-outline tw-flex-1" onclick="closeDrawer()">Cancel</button>
  </div>
</div>
```

### CSS

```css
/* Hide scrollbar */
.hide-scrollbar::-webkit-scrollbar { display: none; }
.hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }

/* Product image wrapper — aspect ratio driven by class from settings */
.sw-product-img-wrap {
  position: relative; width: 100%; overflow: hidden;
  background: #f9f9f9; display: block;
}
.aspect-square   { aspect-ratio: 1 / 1; }
.aspect-portrait { aspect-ratio: 3 / 4; }
.aspect-vertical { aspect-ratio: 5 / 7; }
.aspect-tall     { aspect-ratio: 2 / 3; }

/* Sold Out badge */
.sold-out-badge {
  position: absolute; top: 10px; right: 10px;
  background: #e8e0d6; color: #000;
  font-size: 10px; font-weight: 600;
  padding: 4px 10px; z-index: 5;
  letter-spacing: 0.02em; font-family: 'Figtree', sans-serif;
}

/* Product info row */
.product-info-section { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-top: 10px; padding: 0 1px; }
.product-details { flex: 1; min-width: 0; }
.product-title {
  display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden;
  font-family: 'Figtree', sans-serif; font-weight: 700; font-size: 12px;
  letter-spacing: 0.025em; text-transform: uppercase; color: #000;
  text-decoration: none; line-height: 1.3; transition: opacity 0.2s;
}
.price-container { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 4px; }
.price-current { font-size: 11px; font-weight: 500; color: #ef4444; }
.price-current.no-sale { color: #000; }
.price-compare { font-size: 11px; color: #6b7280; text-decoration: line-through; }

/* Add button */
.direct-add-btn {
  background: transparent; border: none; padding: 2px 0 0;
  color: #000; cursor: pointer; transition: opacity 0.2s, transform 0.2s;
  display: flex; align-items: center;
}
.direct-add-btn:hover { opacity: 0.6; transform: scale(1.05); }

/* Drawer overlay */
.drawer-overlay { opacity: 0; pointer-events: none; transition: opacity 0.3s ease; backdrop-filter: blur(4px); }
.drawer-overlay.active { opacity: 1; pointer-events: auto; }

/* Drawer slide-up */
.bottom-drawer { transform: translateY(120%); transition: transform 0.4s cubic-bezier(0.32,0.72,0,1); }
.bottom-drawer.active { transform: translateY(0); }

/* Size pills */
.size-pill {
  display: inline-flex; justify-content: center; align-items: center;
  height: 42px; border: 1px solid #eaeaea; border-radius: 9999px;
  font-size: 13px; color: #111; cursor: pointer; transition: all 0.2s;
  min-width: 64px; padding: 0 16px; background: #fff;
}
.size-pill:hover { border-color: #000; }
.size-pill.selected { background: #111; color: #fff; border-color: #111; }
.size-pill.disabled { opacity: 0.3; text-decoration: line-through; pointer-events: none; }

/* Drawer buttons */
.btn-solid { border: 1px solid #111; border-radius: 9999px; padding: 14px; font-size: 13px; color: #fff; background: #111; cursor: pointer; transition: all 0.2s; }
.btn-solid:hover { background: #000; }
.btn-outline { border: 1px solid #e0e0e0; border-radius: 9999px; padding: 14px; font-size: 13px; color: #111; background: #fff; cursor: pointer; transition: all 0.2s; }
.btn-outline:hover { border-color: #ccc; }
```

### JS

```javascript
// Mock sizes — replace with real variant data from your storefront API
var MOCK_SIZES = ['XS', 'S', 'M', 'L', 'XL'];
var selectedSize = null;

function openQuickAdd(e, btn) {
  e.preventDefault();
  e.stopPropagation();
  selectedSize = null;

  var card = btn.closest('[data-title]');
  document.getElementById('qa-title').textContent = card ? card.dataset.title : '';
  document.getElementById('qa-error').classList.add('tw-hidden');

  // Render size pills
  var sizesEl = document.getElementById('qa-sizes');
  sizesEl.innerHTML = '';
  MOCK_SIZES.forEach(function(size) {
    var pill = document.createElement('div');
    pill.className = 'size-pill';
    pill.textContent = size;
    pill.onclick = function() {
      document.querySelectorAll('#qa-sizes .size-pill').forEach(function(p) { p.classList.remove('selected'); });
      pill.classList.add('selected');
      selectedSize = size;
      document.getElementById('qa-error').classList.add('tw-hidden');
    };
    sizesEl.appendChild(pill);
  });

  document.getElementById('qa-overlay').classList.add('active');
  document.getElementById('qa-drawer').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function addToCart() {
  if (!selectedSize) {
    document.getElementById('qa-error').classList.remove('tw-hidden');
    return;
  }
  // Replace with your actual add-to-cart API call
  alert('Added ' + selectedSize + ' to cart!');
  closeDrawer();
}

function closeDrawer() {
  document.getElementById('qa-overlay').classList.remove('active');
  document.getElementById('qa-drawer').classList.remove('active');
  document.body.style.overflow = '';
}
```

> **Tip:** On the live storefront, replace `MOCK_SIZES` with a real `prebit.products.get(handle)` call to load variants/options (raw field names — see the Products SDK doc), and `addToCart()` with `prebit.cart.add({ productId, variantId, quantity })`.

---

## Scrolling Marquee

Infinite CSS marquee with configurable text items as blocks. Matches `scrolling-marquee.liquid` exactly — each text item is a block so merchants can add/remove/reorder entries.

> **Warning:** This section uses **blocks**. Define them in the `<schema>` block and loop over them with `{{#blocks}}...{{/blocks}}` in `<template>`.

### Schema

```json
{
  "schema": [
    { "type": "range", "id": "speed",        "label": "Speed (seconds)", "min": 10, "max": 100, "step": 2,  "default": 40 },
    { "type": "color", "id": "bg_color",     "label": "Background",                                         "default": "transparent" },
    { "type": "color", "id": "text_color",   "label": "Text Color",                                         "default": "#0a0a0a" },
    { "type": "color", "id": "star_color",   "label": "Star Color",                                         "default": "#c9c5b9" },
    { "type": "color", "id": "border_color", "label": "Border Color",                                       "default": "#eeebe2" }
  ],
  "blocks": [
    {
      "type": "text_item",
      "name": "Text Item",
      "settings": [
        { "type": "text", "id": "text", "label": "Text", "default": "Unsanforized raw denim" }
      ]
    }
  ]
}
```

### HTML

```html
<section class="marquee-section"
  style="background: {{ settings.bg_color }};
         border-top: 1px solid {{ settings.border_color }};
         border-bottom: 1px solid {{ settings.border_color }};
         overflow: hidden;
         padding: 14px 0;">

  <div class="marquee-viewport">
    <!-- JS will clone this wrapper 3 more times for seamless looping -->
    <div class="marquee-track"
      style="color: {{ settings.text_color }};
             --speed: {{ settings.speed }}s;
             --star: {{ settings.star_color }};">
      {{#blocks}}
      <span class="marquee-item">
        {{ settings.text }}
        <!-- star color comes from --star: inside {{#blocks}}, "settings" is the
             BLOCK's settings (only has .text), so we can't read settings.star_color here -->
        <span class="marquee-star">✦</span>
      </span>
      {{/blocks}}
    </div>
  </div>
</section>
```

### CSS

```css
.marquee-section { user-select: none; }

.marquee-viewport {
  display: flex;
  overflow: hidden;
  width: 100%;
}

.marquee-track {
  display: flex;
  white-space: nowrap;
  font-family: 'Geist Mono', ui-monospace, monospace;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  width: max-content;
  animation: marquee-scroll var(--speed, 40s) linear infinite;
  will-change: transform;
}

.marquee-item {
  display: inline-flex;
  align-items: center;
  gap: 48px;
  padding-right: 48px;
}

.marquee-star {
  display: inline-block;
  line-height: 1;
  color: var(--star, #c9c5b9);
}

@keyframes marquee-scroll {
  from { transform: translateX(0); }
  to   { transform: translateX(-50%); }
}
```

### JS

```javascript
// Duplicate the track so the animation loops seamlessly.
// We clone the original items once — CSS animates translateX(-50%) which
// scrolls exactly one set, then snaps back invisibly.
(function() {
  var section = document.currentScript.closest('[data-section]');
  var track = section.querySelector('.marquee-track');
  if (!track) return;

  // Clone all current items and append them so we have 2 copies
  var items = track.querySelectorAll('.marquee-item');
  items.forEach(function(item) {
    var clone = item.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track.appendChild(clone);
  });

  // Pause on hover
  track.addEventListener('mouseenter', function() {
    track.style.animationPlayState = 'paused';
  });
  track.addEventListener('mouseleave', function() {
    track.style.animationPlayState = 'running';
  });
})();
```

> **Note:** The JS scopes its query with `document.currentScript.closest('[data-section]')` so the selector won't accidentally match a marquee in another section on the same page.

> **Tip:** Add 6–8 block instances (in the sidebar, or the Schema Builder's Blocks panel) for the best visual result. With too few items the track is short and the clone seam may be visible.

---

## Collection Grid

Bento-style collection showcase. Loops over `collections` and links to each.

### Schema

```json
{
  "schema": [
    { "type": "text",  "id": "heading", "label": "Heading",      "default": "Shop by Category" },
    { "type": "color", "id": "overlay", "label": "Card overlay", "default": "#00000040" }
  ],
  "blocks": []
}
```

### HTML

```html
<section class="collection-grid">
  <div class="container">
    <h2 class="section-title">{{ settings.heading }}</h2>
    <div class="grid-bento">
      {{#collections}}
      <a href="{{ url }}" class="coll-card" style="background-image: url('{{ image }}')">
        <div class="coll-overlay" style="background: {{ settings.overlay }}"></div>
        <div class="coll-label">
          <p class="coll-name">{{ title }}</p>
          <p class="coll-count">{{ productCount }} products</p>
        </div>
      </a>
      {{/collections}}
    </div>
  </div>
</section>
```

### CSS

```css
.collection-grid { padding: 5rem 0; background: #f9fafb; }
.grid-bento { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 1rem; }
.coll-card { position: relative; aspect-ratio: 4/3; display: flex; align-items: flex-end; text-decoration: none; border-radius: 8px; overflow: hidden; background-size: cover; background-position: center; }
.coll-overlay { position: absolute; inset: 0; }
.coll-label { position: relative; z-index: 1; padding: 1.25rem; color: white; }
.coll-name { font-weight: 700; font-size: 1rem; }
.coll-count { font-size: 0.8rem; opacity: 0.8; margin-top: 0.2rem; }
```

---

## FAQ Accordion

Uses **blocks** — each FAQ item is a block. Runs natively with `<details>`/`<summary>`, no JS needed.

### Schema

```json
{
  "schema": [
    { "type": "text",  "id": "heading", "label": "Section heading", "default": "Frequently Asked Questions" },
    { "type": "color", "id": "bg",      "label": "Background",      "default": "#ffffff" }
  ],
  "blocks": [
    {
      "type":  "faq_item",
      "name":  "FAQ Item",
      "limit": 20,
      "settings": [
        { "type": "text",     "id": "question", "label": "Question", "default": "What is your return policy?" },
        { "type": "textarea", "id": "answer",   "label": "Answer",   "default": "We accept returns within 30 days." }
      ]
    }
  ]
}
```

### HTML

```html
<section class="faq-section" style="background: {{ settings.bg }}">
  <div class="container">
    <h2 class="section-title">{{ settings.heading }}</h2>
    <div class="faq-list">
      {{#blocks}}
      <details class="faq-item">
        <summary class="faq-question">{{ settings.question }}</summary>
        <div class="faq-answer">{{ settings.answer }}</div>
      </details>
      {{/blocks}}
    </div>
  </div>
</section>
```

### CSS

```css
.faq-section { padding: 5rem 0; }
.faq-list { max-width: 720px; margin: 0 auto; }
.faq-item { border-bottom: 1px solid #e5e7eb; padding: 0.5rem 0; }
.faq-question { list-style: none; display: flex; justify-content: space-between; align-items: center; cursor: pointer; padding: 1rem 0; font-weight: 600; font-size: 0.95rem; }
.faq-question::after { content: '+'; font-size: 1.25rem; color: var(--primary-color, #6366f1); }
.faq-item[open] .faq-question::after { content: '−'; }
.faq-answer { padding: 0 0 1rem; font-size: 0.9rem; color: #6b7280; line-height: 1.7; }
```
