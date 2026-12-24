<!-- Copied from https://admin.prebit.in/docs/editor-theme-variables.md by scripts/sync-references.mjs. -->

# Theme Variables

*Global design tokens — colors, spacing, border-radius, container width — defined once in settings.schema.json and emitted as CSS custom properties into every section iframe.*

> **Note:** **Why these files exist:** Instead of hardcoding `#6366f1` in ten different sections, define a `primaryColor` token once. Every section uses `var(--primary-color)`. When the merchant changes the color, all sections update automatically.

## settings.schema.json

This file defines what design-token fields exist — the same `SchemaField[]` format as section schemas, but stored as a flat array (not wrapped in `{ schema, blocks }`).

**theme/settings.schema.json**

```json
[
  {
    "type":    "color",
    "id":      "primaryColor",
    "label":   "Primary color",
    "default": "#6366f1"
  },
  {
    "type":    "color",
    "id":      "secondaryColor",
    "label":   "Secondary color",
    "default": "#f59e0b"
  },
  {
    "type":    "range",
    "id":      "radius",
    "label":   "Border radius (px)",
    "min":     0,
    "max":     24,
    "step":    2,
    "default": 8,
    "unit":    "px"
  },
  {
    "type":    "range",
    "id":      "containerWidth",
    "label":   "Container width (px)",
    "min":     800,
    "max":     1600,
    "step":    40,
    "default": 1200,
    "unit":    "px"
  },
  {
    "type":    "select",
    "id":      "buttonStyle",
    "label":   "Button style",
    "options": [
      { "value": "filled",   "label": "Filled" },
      { "value": "outlined", "label": "Outlined" },
      { "value": "ghost",    "label": "Ghost" }
    ],
    "default": "filled"
  },
  {
    "type":    "font_picker",
    "id":      "displayFont",
    "label":   "Display font",
    "default": "Playfair Display"
  }
]
```

> **Tip:** You can edit this file in JSON mode or switch to **Visual mode** (the JSON/Visual toggle in the title bar) to use the same drag-and-drop field editor as section schemas.

---

## settings.json

Stores the merchant's saved values for each field. Keys match the `id` values from the schema. This file is what you'd edit directly if you want to set initial values programmatically.

**theme/settings.json**

```json
{
  "primaryColor":   "#6366f1",
  "secondaryColor": "#f59e0b",
  "radius":         8,
  "containerWidth": 1200,
  "buttonStyle":    "filled",
  "displayFont":    "Playfair Display"
}
```

> **Note:** The visual builder sidebar's **Theme settings → Design tokens** panel also edits these values directly (no code required) — it reads whatever schema this file declares and renders the matching control for each field (color swatch, slider, select, font picker). It only edits values, never the schema itself — add or remove fields here, in the code editor.

---

## How they become CSS variables

Before any section CSS loads, the renderer injects a `<style>:root { … }</style>` block into the iframe head. Each token is converted: the field `id` is kebab-cased to form the CSS property name.

| Field id | CSS custom property | Rule |
| --- | --- | --- |
| primaryColor | --primary-color | camelCase → kebab-case |
| secondaryColor | --secondary-color |  |
| radius | --radius |  |
| containerWidth | --container-width |  |
| buttonStyle | --button-style |  |
| displayFont | --display-font |  |

```css
/* Injected automatically before theme.css */
:root {
  --primary-color:   #6366f1;
  --secondary-color: #f59e0b;
  --radius:          8px;
  --container-width: 1200px;
  --button-style:    filled;
  --display-font:    Playfair Display;
  /* …plus font variables from the store's global fonts: */
  --font-heading:    Inter;
  --font-body:       Inter;
}
```

## Using CSS variables in sections

**<section>.css**

```css
.hero {
  background: var(--primary-color);
  border-radius: var(--radius);
}
.hero-container {
  max-width: var(--container-width, 1200px);
  margin: auto;
  padding: 0 1.5rem;
}
h1, h2 {
  font-family: var(--display-font, var(--font-heading, sans-serif));
}
.btn {
  border-radius: var(--radius);
  background: var(--primary-color);
  color: white;
}
```

## Using tokens in templates

Token values are also available in the template context as `{{ theme.settings.<id> }}`. Use this when the value needs to appear in markup rather than CSS (e.g. as an `aria-label`, or inline style that CSS variables can't reach).

```html
<!-- CSS variable (preferred for styling) -->
<div style="background: var(--primary-color)">…</div>

<!-- Template value (for markup, aria, or non-CSS uses) -->
<div style="background: {{ theme.settings.primaryColor }}"
     aria-label="Brand color: {{ theme.settings.primaryColor }}">
  …
</div>
```

### Checking a select value in a template

```html
<!-- Conditionally apply a class based on the button style token -->
{{#theme.settings.buttonStyle}}
<button class="btn btn--{{ theme.settings.buttonStyle }}">
  Shop now
</button>
{{/theme.settings.buttonStyle}}
```
