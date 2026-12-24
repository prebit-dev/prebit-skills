<!-- Copied from https://admin.prebit.in/docs/editor-theme-files.md by scripts/sync-references.mjs. -->

# Theme Files

*Global files injected once per page. Edit once, applied everywhere. Think of them as your store's global stylesheet, script bundle, and HTML head. Header and Footer aren't files — see the Header/Footer groups section below.*

## theme.bit

The actual Shopify `theme.liquid` equivalent — a real Handlebars template that owns the **entire document**, `<!doctype html>` down to `</html>`. It's compiled like any section, with full access to `{{ store.* }}`/`{{ theme.* }}`, plus six reserved values the renderer fills in before compiling — you decide where each one goes:

- `{{{ page_meta }}}` — per-page `<title>`/meta tags
- `{{{ theme_styles }}}` — Google Fonts, CSS variables, `theme.css`, section CSS
- `{{{ header_group }}}` — the Header group's rendered sections
- `{{{ content_for_layout }}}` — the current page's own sections
- `{{{ footer_group }}}` — the Footer group's rendered sections
- `{{{ theme_scripts }}}` — `theme.global.js` and editor-preview dev scripts

> **Note:** Triple braces (`{{{ }}}`), not double — these values are pre-rendered HTML; double braces would HTML-escape them into visible text instead of real markup.

> **Warning:** `<html>`/`<head>`/`<body>` and `{{{ content_for_layout }}}` are required — saving without any one of them is rejected, since a missing structural tag is a malformed document and a missing `content_for_layout` means the page's own content never renders on *any* route, with no visible error pointing at why. Everything else (the other four placeholders, ordering, extra wrapper markup) is yours to break.

> **Warning:** Handlebars compiles the **entire file**, including text inside `<!-- HTML comments -->` — there's no HTML-aware exemption for them. An HTML comment that happens to contain `{{ }}` (e.g. a placeholder-style example, or just describing another tag) is still parsed as Handlebars and breaks the whole document's compile if it isn't valid syntax. Use `{{!-- a real Handlebars comment --}}` instead of an HTML comment for anything you want genuinely ignored — see [Template Syntax → Comments](https://admin.prebit.in/code-editor-docs/template-syntax).

### The default template

Every store starts from this shell (and it's exactly what renders if you ever clear `theme.bit` back to empty) — edit it freely, reorder the placeholders, wrap them in your own markup, add your own `<html lang>`/favicon/CDN imports. Nothing stops you from breaking your own document structure — that's the tradeoff for owning it outright, same as Shopify's `theme.liquid`.

**theme/theme.bit**

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
{{{ page_meta }}}
<!-- Your CDN imports go here: Tailwind, Swiper, Alpine, fonts, GTM… -->
<link rel="icon" href="{{ store.favicon }}">
{{{ theme_styles }}}
</head>
<body>
{{{ header_group }}}
{{{ content_for_layout }}}
{{{ footer_group }}}
{{{ theme_scripts }}}
</body>
</html>
```

### Import Tailwind CSS (CDN)

**theme/theme.bit**

```html
<!-- inside <head>, alongside {{{ theme_styles }}} -->
<script src="https://cdn.tailwindcss.com"></script>
<script>
  // Extend Tailwind config here if needed
  tailwind.config = {
    theme: {
      extend: {
        colors: { brand: '#6366f1' }
      }
    }
  }
</script>
```

### Import multiple CDN libraries

**theme/theme.bit**

```html
<!-- Swiper for carousels -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.css" />
<script src="https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js"></script>

<!-- Alpine.js for lightweight interactivity -->
<script defer src="https://cdn.jsdelivr.net/npm/alpinejs@3.x.x/dist/cdn.min.js"></script>

<!-- Custom Google Font (alongside the store's global fonts) -->
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&display=swap" rel="stylesheet">
```

> **Note:** Google Fonts for the store's **global font settings** (headingFont, bodyFont…) come in through `{{{ theme_styles }}}` — you don't need to add them here. Only add extra fonts your sections need independently.

### Meta tags and SEO

**theme/theme.bit**

```html
<!-- Open Graph defaults for sections that embed social previews -->
<meta property="og:site_name" content="{{ store.name }}" />
```

---

## Header / Footer groups

Header and Footer aren't theme *files* — they're real groups (Shopify "header-group"/"footer-group" parity): ordered lists of section instances, placed wherever `theme.bit` puts `{{{ header_group }}}`/`{{{ footer_group }}}` (top/bottom of `<body>` by default). The section lists themselves are managed entirely in the **visual page builder's sidebar**, not the code editor — each group has its own "+ Add section", and you can add as many sections as you like, reorder them, and give each its own settings/blocks, exactly like a page's own section list.

Under the hood each group is just an array of section instances (`customTheme.headerSections` / `footerSections`) referencing real entries from `sections/` by key — so a section you author once (a logo bar, a nav, a copyright line) can be reused across the header, the footer, and any page.

> **Note:** Looking for the file that used to define a single pinned header or footer section (`theme/header.bit`/`footer.bit`)? That file is gone — its content is now just a normal entry under `sections/`, added to the Header or Footer group from the visual builder.

---

## theme.css

The global stylesheet injected into every iframe after the CSS variables block but before each section's own CSS. Use it for resets, utility classes, and shared component styles.

### Global reset + utilities

**theme/theme.css**

```css
/* Reset */
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
img, video { max-width: 100%; display: block; }

/* Typography defaults using injected font CSS variables */
body {
  font-family: var(--font-body, Inter, sans-serif);
  color: #111827;
  line-height: 1.6;
}
h1, h2, h3, h4, h5, h6 {
  font-family: var(--font-heading, Inter, sans-serif);
  line-height: 1.25;
}

/* Container utility */
.container {
  width: 100%;
  max-width: var(--container-width, 1200px);
  margin-inline: auto;
  padding-inline: 1.5rem;
}

/* Theme variable usage */
a { color: var(--primary-color, #6366f1); }
.btn-primary {
  background: var(--primary-color, #6366f1);
  color: white;
  border-radius: var(--radius, 8px);
  padding: 0.6rem 1.25rem;
  font-weight: 600;
  border: none;
  cursor: pointer;
}
```

> **Tip:** CSS custom properties from `theme/settings.schema.json` (like `--primary-color`, `--radius`) are injected before `theme.css`, so you can use them freely here.

---

## theme.global.js

Bundled into `theme.bit`'s `{{{ theme_scripts }}}` placeholder as a plain `<script>` tag — wherever `theme.bit` puts that placeholder (end of `<body>` by default) is where it runs. Use it for global runtime behaviour — event delegation, analytics, format utilities, anything every section can rely on having run first.

> **Note:** This runs differently depending on where you're looking at it. In the **code editor preview**, all sections share one sandboxed `<iframe sandbox="allow-scripts">` — this script runs inside that frame and cannot reach the dashboard's cookies, localStorage, or Redux store; it can only `postMessage` to the parent if it needs to talk to the editor UI. On the **live storefront** there is no iframe at all — every section renders straight into the real page, so this script runs in the real `window` with full access (and `window.prebit` is directly available — no `postMessage` indirection needed). Write code that works either way; don't rely on iframe isolation as a feature.

### Format helper

**theme/theme.global.js**

```javascript
// Format a number as store currency — available to every section's own <script>
window.formatMoney = function(amount, currencyCode) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currencyCode || 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

// Lazy-load images using IntersectionObserver
document.querySelectorAll('img[data-src]').forEach(function(img) {
  var io = new IntersectionObserver(function(entries) {
    entries.forEach(function(e) {
      if (e.isIntersecting) { img.src = img.dataset.src; io.disconnect(); }
    });
  });
  io.observe(img);
});
```

### Section-view analytics (example)

**theme/theme.global.js**

```javascript
// Fire a custom section-view event when any section becomes visible.
// prebit.events.emit() also accepts event names you make up yourself —
// it's not limited to the SDK's built-in event names.
var observer = new IntersectionObserver(function(entries) {
  entries.forEach(function(e) {
    if (e.isIntersecting && e.target.dataset.section) {
      if (window.prebit) prebit.events.emit('my-theme:section-viewed', { key: e.target.dataset.section });
    }
  });
}, { threshold: 0.3 });

document.querySelectorAll('[data-section]').forEach(function(el) {
  observer.observe(el);
});
```

---

### A minimal footer section

Typical use: a minimal copyright bar or a trust-badge row that should appear below every page on the storefront. Author it as a normal `.bit` section under `sections/`, then add it to the Footer group from the visual builder — settings/blocks are edited there, not here.

**sections/site-footer.bit**

```html
<template>
<footer class="site-footer">
  © {{ store.name }} · All rights reserved
</footer>
</template>

<style>
.site-footer {
  padding: 1.5rem;
  text-align: center;
  font-size: 0.8rem;
  color: #9ca3af;
  border-top: 1px solid #f3f4f6;
  font-family: var(--font-body, sans-serif);
}
</style>
```
