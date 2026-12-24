<!-- Copied from https://admin.prebit.in/docs/editor-snippets.md by scripts/sync-references.mjs. -->

# Snippets

*Snippets are the store-wide shared-file pool. An .html snippet is a reusable Handlebars partial — write it once and include it anywhere with {{> snippet-name }}. .css and .js snippets are shared stylesheets/scripts that sections pull in with @import — see Sections & Schema for that side of it.*

## Creating a snippet

Click the `+` icon next to `snippets/` in the file tree and type the filename **with its extension** — `.html` for a partial, `.css` or `.js` for an import-only shared file. The extension decides what the snippet *is*; it's fixed at creation time and can't be changed afterwards (delete and recreate under a different extension if you need to).

| Extension | kind | Usable as |
| --- | --- | --- |
| `.html` | partial | Handlebars partial — `{{> name }}` (without the extension) |
| `.css` | css | `@import` target inside a section's `<style>` block only |
| `.js` | js | `@import` target inside a section's `<script>` block only |

> **Note:** Snippet names must be unique per store (full filename, including extension). For an `.html` snippet, drop the extension when calling it: `product-card.html` is called as `{{> product-card }}` — Handlebars partial names never carry a file extension. `.css`/`.js` snippets keep their full name (`shared-tokens.css`) since `@import` paths need it, and they are **never** partial-callable — `{{> shared-tokens }}` against a `.css`-kind snippet is an error, not a silent no-op.

## Including a snippet

```html
<!-- In a section HTML file or another snippet -->
{{> product-card }}

<!-- Inside a loop — snippet receives each iteration's context -->
{{#products}}
  {{> product-card }}
{{/products}}

<!-- In a Header/Footer group section, or any other section — works everywhere -->
{{> store-header }}
```

## Context inheritance

By default a snippet receives whatever context is active at the point it's called — no arguments, you share context by where you place the partial tag.

**snippets/product-card.html**

```html
<!-- Called inside {{#products}}…{{/products}}, so product fields are in scope directly -->
<a href="{{ url }}" class="card">
  <div class="card-image">
    <img src="{{ image }}" alt="{{ title }}" loading="lazy">
    {{#onSale}}<span class="badge-sale">Sale</span>{{/onSale}}
  </div>
  <div class="card-body">
    <p class="vendor">{{ vendor }}</p>
    <h3 class="title">{{ title }}</h3>
    <div class="price">
      {{#onSale}}<s class="compare">{{ compareAtPrice }}</s>{{/onSale}}
      <strong>{{ price }}</strong>
    </div>
  </div>
</a>
```

> **Tip:** Outer-scope variables resolve automatically inside a loop, no special syntax needed: `{{ settings.showVendor }}` reaches the section's settings while looping over `products`, the same way it would outside the loop. (Plain Handlebars only checks the innermost context for a bare path — this codebase enables a compatibility mode that walks up to the section's scope automatically, matching how the old Mustache engine always behaved.)

---

## Passing explicit values (props)

Context inheritance isn't the only option. Handlebars supports passing explicit values into a partial — like arguments to a function call — instead of relying on whatever happens to be in scope at the call site.

### Hash parameters

`{{> snippet key=value }}` calls the snippet with a context containing **only** the hash keys you pass — it does **not** inherit the calling context. This is the right form when a snippet is a self-contained component that shouldn't depend on whatever happens to be in scope.

**snippets/color-badge.html**

```html
<span style="background: {{ accentColor }};">{{ label }}</span>
```

```html
{{> color-badge accentColor="#ff0000" label="Sale" }}
{{> color-badge accentColor="#16a34a" label="In stock" }}
```

> **Note:** Each call is independent — passing `accentColor="#16a34a"` to the second call has no effect on the first. There's no shared/leaked state between calls.

> **Warning:** Only these two forms exist — a bare `{{> snippet }}` (full inherit) and `{{> snippet key=value }}` (isolated, hash-only). There is no positional form: `{{> snippet . accentColor="..." }}` (leading `.` to layer a hash onto the inherited context) and `{{> snippet someObject }}` (a single positional argument replacing the whole context) are real Handlebars features but **not** part of `.bit`'s own grammar — if a snippet needs a specific field *plus* everything else from the call site, pass each field you need as its own hash key instead (`{{> color-badge title=title price=price accentColor="#ff0000" }}`).

---

## Snippets calling other snippets

Snippets can include other snippets. This is useful for composition — a `product-grid.html` snippet that renders a grid and delegates each card to `product-card.html`.

**snippets/product-grid.html**

```html
<div class="product-grid" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.5rem;">
  {{#products}}
    {{> product-card }}
  {{/products}}
</div>
```

> **Warning:** The renderer caps **total partial calls at 30** across a single render. A cycle (A includes B, B includes A) will throw a *Partial recursion limit reached* error, visible as a red overlay in the preview pane.

---

## Sharing CSS/JS across sections (`.css` / `.js` snippets)

A `.css` or `.js` snippet is never rendered as a partial — it's a named block of text that a section pulls in with `@import`, from inside its own `<style>` or `<script>` block:

**snippets/shared-tokens.css**

```css
:root { --card-radius: 12px; --card-shadow: 0 2px 8px rgba(0,0,0,.08); }
```

**sections/product-card.bit — <style> block**

```css
@import "../snippets/shared-tokens.css";

.card { border-radius: var(--card-radius); box-shadow: var(--card-shadow); }
```

> **Note:** Resolution happens at render time, recursively (an imported file can itself `@import`), capped at 30 resolved imports per block. Edit `shared-tokens.css` once and every section importing it picks up the change on the next render — nothing is baked in at save time.

> **Warning:** Kind must match the block: a `.css` snippet can only be imported inside `<style>`, a `.js` snippet only inside `<script>`. Importing the wrong kind, a missing file, or exceeding the cap renders an inline `/* @import error: ... */` comment rather than crashing the page. A section can also `@import "./local.ext"` from its **own** sibling files (not the shared snippet pool) — see Sections & Schema.

---

## Common snippet patterns

### Reusable button

**snippets/btn-primary.html**

```html
<a href="{{ url }}" class="btn-primary" style="
  display: inline-block;
  background: var(--primary-color, #6366f1);
  color: white;
  padding: 0.75rem 1.5rem;
  border-radius: var(--radius, 8px);
  font-weight: 600;
  text-decoration: none;
">
  {{ label }}
</a>
```

### Star rating

**snippets/star-rating.html**

```html
<div class="stars" aria-label="{{ rating }} out of 5">
  <span style="color: #f59e0b;">★★★★★</span>
  <span style="color: #d1d5db; letter-spacing: -0.1em; margin-left: -5.2em; opacity: calc(1 - {{ rating }} / 5)">★★★★★</span>
  <span style="font-size: 0.8em; color: #9ca3af;">({{ reviewCount }})</span>
</div>
```

### Page header with store branding

**snippets/page-header.html**

```html
<header style="
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.5rem;
  border-bottom: 1px solid #f3f4f6;
">
  <a href="{{ store.url }}">
    {{#store.logoUrl}}
      <img src="{{ store.logoUrl }}" alt="{{ store.name }}" style="height: 2rem;">
    {{/store.logoUrl}}
    {{^store.logoUrl}}
      <strong>{{ store.name }}</strong>
    {{/store.logoUrl}}
  </a>
  <nav>
    <a href="{{ store.url }}/cart" style="text-decoration: none; color: inherit;">
      Cart ({{ cart.itemCount }})
    </a>
  </nav>
</header>
```

---

## Editing and deleting snippets

Click on a snippet in the tree to open it in the editor. Changes are tracked (shown with a `●` dot) and saved with Cmd/Ctrl+S. To delete a snippet, hover its row and click the trash icon — this permanently removes it from the database and will break any `{{> snippet-name }}` references in sections that use it.
