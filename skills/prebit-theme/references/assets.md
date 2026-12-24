<!-- Copied from https://admin.prebit.in/docs/editor-assets.md by scripts/sync-references.mjs. -->

# Assets

*Upload images, SVGs, fonts, and other files. They're stored on Cloudflare R2 and referenced in any template with {{ asset_url assets "logo.svg" }}.*

## Uploading assets

In the file tree, expand the `assets/` folder. Click the **Upload asset** link at the bottom of the folder. A file picker opens. Select a file — it's uploaded immediately to R2 and appears in the tree.

> **Note:** Upload is triggered by picking a file. There's no confirmation step — the upload happens automatically. The page reloads after upload to reflect the new asset in the VFS.

## Supported file types

| Category | Extensions |
| --- | --- |
| Images | .png, .jpg, .jpeg, .gif, .webp, .avif, .svg |
| Video | .mp4, .webm |
| Fonts | .woff, .woff2, .ttf |
| Code/data | .css, .js, .json |

## Referencing assets in templates

Use the `asset_url` function with the filename you see in the `assets/` folder:

```html
<img src="{{ asset_url assets "logo.svg" }}" alt="{{ store.name }}">
```

`asset_url` takes the `assets` object (always available in templates) and a filename, and gives back the file's URL. The filename is matched ignoring case, and a leading `assets/` is allowed. If the store has no file with that name it gives back an empty value — the page still renders, with an empty `src` — so check the name if an image doesn't show up. (`prebit theme check` warns about names it can't find.)

> **Note:** This resolves everywhere — inside a section's `<template>` (Header/Footer group sections are regular sections too — they render through the same pipeline), in snippets, and inside `theme.bit` itself. The **Copy URL** button (below) is still handy if you need the literal R2 URL outside a template (an external tool, a CSS `@import`ed file, etc.).

| Uploaded as | Reference in template |
| --- | --- |
| logo.svg | `{{ asset_url assets "logo.svg" }}` |
| hero-banner.jpg | `{{ asset_url assets "hero-banner.jpg" }}` |
| product-bg.png | `{{ asset_url assets "product-bg.png" }}` |
| custom-font.woff2 | `{{ asset_url assets "custom-font.woff2" }}` |
| swiper.min.js | `{{ asset_url assets "swiper.min.js" }}` |

> **Warning:** Two files whose names differ only by case or by dots-versus-dashes (`a.b.png` and `a-b.png`) address the same asset, and the later upload replaces the earlier one. Name your files distinctly.

> **Note:** **Older docs showed `{{ assets.logo-svg.url }}`.** That form isn't valid `.bit`: an identifier can't contain a dash, so it fails to compile. Use `asset_url`.

## Usage examples

### Logo image

```html
<img
  src="{{ asset_url assets "logo.svg" }}"
  alt="{{ store.name }}"
  style="height: 2.5rem; width: auto;"
>
```

### Background image

```css
/* In a section's <style> block — asset URL is a fixed value, not a CSS variable. */
/* Reference it in the HTML via {{ asset_url assets "..." }} first, then apply via inline style. */
```

```html
<!-- Inside a section's <template> (works the same way inside theme.bit) -->
<section style="background-image: url('{{ asset_url assets "hero-banner.jpg" }}'); background-size: cover;">
  …
</section>
```

### Only when the asset exists

```html
{{#if (asset_url assets "promo.png")}}
  <img src="{{ asset_url assets "promo.png" }}" alt="Promotion">
{{/if}}
```

### Self-hosted font (in theme.bit)

theme.bit compiles `{{ }}` tags like any template, so reference the asset directly — no need to paste a literal URL:

**theme/theme.bit**

```html
<style>
  @font-face {
    font-family: 'MyBrandFont';
    src: url('{{ asset_url assets "brand-font.woff2" }}') format('woff2');
    font-display: swap;
  }
  body { font-family: 'MyBrandFont', sans-serif; }
</style>
```

### Self-hosted JS library (in theme.bit)

**theme/theme.bit**

```html
<!-- Load from your assets folder instead of a CDN -->
<script src="{{ asset_url assets "swiper.min.js" }}"></script>
```

## Copying the reference

Click on an asset in the file tree to open its Asset View. Two buttons appear:

Copy template ref

Copies `{{ asset_url assets "<name>" }}` to your clipboard — paste into a section template or theme.bit, both resolve it the same way.

Copy URL

Copies the raw R2 CDN URL — useful for pasting into external tools.

> **Tip:** For images, the Asset View also shows a thumbnail preview so you can confirm you uploaded the right file before copying the reference.
