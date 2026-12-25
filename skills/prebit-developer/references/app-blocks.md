<!-- Copied from https://docs.prebit.in/llms.mdx/docs/app-blocks/content.md by scripts/sync-references.mjs. -->

# App Blocks

An **app block** is a small piece of storefront UI your app provides: a
reviews list, a star rating, a size guide. A merchant adds it to a page from
the theme editor, like any other block, and sets its options in the editor's
settings panel.

Blocks are real and live today. Prebit Engage's `product_reviews` and
`star_rating` blocks are built on exactly the mechanism below.

<Callout type="info" title="Blocks vs. embeds">
  An **embed** (`embeds` in the manifest) is one entry point that loads on
  every page once the merchant turns it on, such as a chat bubble or a promo
  bar. A **block** is a type of content the merchant places where they want
  it, and may place more than once. Both run in the
  [Extension Runtime](https://docs.prebit.in/docs/extension-runtime).
</Callout>

## Declaring blocks

Each entry in `blocks` is a table with its own settings:

```toml
[[blocks]]
id       = "product_reviews"
name     = "Product reviews"
entry    = "blocks/reviews.js"
styles   = ["blocks/reviews.css"]
limit    = 1

  [[blocks.settings]]
  id      = "heading"
  type    = "text"
  label   = "Heading"
  default = "Customer reviews"

  [[blocks.settings]]
  id      = "per_page"
  type    = "range"
  label   = "Reviews per page"
  min     = 3
  max     = 12
  step    = 1
  default = 6
```

| Field | Notes |
| --- | --- |
| `id` | Required and unique within the release. Becomes the `blockId` half of the block's type. |
| `name` | Required. What the merchant sees in the block picker. |
| `entry` | Required. Path of the JavaScript file inside your submitted assets. The review scan fails if the file is missing. |
| `styles` | Optional list of CSS files in your assets. Each one must exist. |
| `limit` | Optional. Maximum placements per page. |
| `settings` | Optional list of settings fields. They use the same field types as theme sections, so the editor's own settings form renders them with no extra work from you. |

<Callout type="warn" title="Old manifests">
  Earlier docs showed `blocks = ["review-widget"]`, a list of plain strings.
  That form is not accepted. `blocks` is a list of tables with `id`, `name`
  and `entry`.
</Callout>

## How a block reaches the page

1. The merchant installs your app. Its blocks appear in the editor's block
   picker, under your app's name.
2. The merchant places one in a section of type `apps`, or as an `@app`
   block inside any section that accepts them. Prebit stores the placement
   with the type `app:{installationId}:{blockId}`.
3. The storefront loads your `entry` and `styles` from Prebit's asset host
   (content-addressed, so what runs is exactly what was reviewed) and runs
   the code inside a sandboxed iframe.
4. The iframe is given a short-lived signed **claim**: which installation,
   which release, which scopes were granted. Anything your block asks for
   through `runtime.*` is checked against that claim.

Your block runs in a cross-origin iframe, so it gets no access to the
storefront's DOM, cookies or storage. It reaches Prebit only through
`runtime.*`, and the network only through the origins you declared in
`network_origins`.

## Rules your assets must follow

The review scan runs the same checks on block assets as on any extension
asset, and rejects the submission on a blocking error:

* No `<script src>` loading from an outside origin.
* No dynamic `import()`, `eval()` or `new Function()`.
* No inline event handlers (`onclick=`), `javascript:` URIs, or
  `<object>`, `<embed>`, `<applet>` tags.
* Every host your code fetches must be listed in `network_origins`.
* Your total size must fit the `performance_budget` you declared.

The full list is on [Review Process](https://docs.prebit.in/docs/review-process).

## Settings you can offer

`settings` uses the same field types as a `.bit` section's schema, so the
editor draws the form for you. Each field needs `id`, `type` and `label`
(and usually a `default`). Extra keys a type needs, such as `options`,
`min`, `max`, `step` or `info`, are passed through unchanged. The merchant's
values are stored with the placement.

<Callout type="warn" title="Reading settings in your block">
  The settings form and the stored values are live. How a third-party
  block reads those values through `runtime.*` is not covered on this page
  yet, because the `runtime.context` keys listed in
  [Extension Runtime](https://docs.prebit.in/docs/extension-runtime) do not include block
  settings. Check there before depending on them.
</Callout>

## Testing a block

Install your app on a test store, open the theme editor, add an **Apps**
section or an `@app` block, and pick your block. The editor preview runs the
same sandbox as the live storefront.

## First-party examples

Prebit Engage ships two blocks you can see in any store that has it
installed:

| Block | What it shows |
| --- | --- |
| `product_reviews` | The review list, summary and write-a-review form on a product page. |
| `star_rating` | A compact star rating, for product cards and headers. |
