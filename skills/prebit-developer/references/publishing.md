<!-- Copied from https://docs.prebit.in/llms.mdx/docs/publishing/content.md by scripts/sync-references.mjs. -->

# Publishing & Manifest

A submission is a manifest (`prebit.app.toml`) + extension assets
(templates/CSS/sandboxed JS, if you have any) + screenshots + policy URLs.
**Your backend source is never part of it** — it never runs on Prebit's
infrastructure, so it isn't relevant to review.

## Full manifest reference

```toml
manifest_version = 1
minimum_platform = "1.0"
runtime          = "v1"   # sandboxed extension-runtime version — versioned
                          # independently of minimum_platform
name             = "Reviews"
version          = "1.2.0"
developer_org    = "acme-labs"

permissions  = ["read_products", "read_customer_pii"]
capabilities = ["can_write_extension_storage", "can_use_billing_api"]

embeds   = ["review-popup"]   # app_embed — Extension Runtime

# Delivered to YOUR server, signed with your client secret. Asking for
# read_customer_pii means the three privacy topics are required.
webhooks = [
  "order.created", "product.updated",
  "customer.data_request", "customer.redact", "store.redact",
]
webhook_url = "https://your-app.com/prebit/webhooks"

# App blocks are tables, not strings — see App Blocks
[[blocks]]
id    = "product_reviews"
name  = "Product reviews"
entry = "blocks/reviews.js"

background_jobs = [{ id = "sync-reviews", capability = "can_register_background_job" }]
scheduled_jobs  = [{ id = "nightly-import", cron = "0 2 * * *" }]

network_origins = ["https://api.reviews-acme.com"]  # sandbox connect-src allowlist ONLY

billing = "prebit"        # or "external"
price   = 299

[app_proxy]               # store.com/apps/track-order/... → your server, signed
subpath = "track-order"
url     = "https://your-app.com/prebit/proxy"

[compatibility]
platform = ">=1.0"
runtime  = ">=1.0"
theme    = ">=2.0"
sdk      = ">=0.1.0"      # informational — @prebit/sdk version this was built against
cli      = ">=0.1.0"      # informational — prebit-cli version this was built against

[performance_budget]
bundle_kb = 150
css_kb    = 30
```

### Field reference

| Field | Notes |
| --- | --- |
| `manifest_version` | Must be `1` |
| `name` | 1–80 chars |
| `version` | Must be semver `x.y.z` |
| `permissions` | Free-form strings today — scopes/capabilities aren't cross-validated against a fixed enum for `permissions` |
| `optional_permissions` | Permissions you ask a store for after install, which the merchant approves. See [OAuth](https://docs.prebit.in/docs/oauth#asking-for-more-permissions-later) |
| `capabilities` | Must be one of the known capability strings (7 exist) — see [Authentication](https://docs.prebit.in/docs/authentication) |
| `blocks` | A list of tables with `id`, `name` and `entry` (plus optional `styles`, `limit`, `settings`). Ids must be unique. See [App Blocks](https://docs.prebit.in/docs/app-blocks). |
| `embeds` | Non-empty identifiers. See [Extension Runtime](https://docs.prebit.in/docs/extension-runtime). |
| `payment_provider` / `shipping_provider` | Only for Prebit's own payment and delivery apps. See [Payment & Delivery Partner Apps](https://docs.prebit.in/docs/provider-apps). |
| `app_proxy` | Optional. `subpath` (2–40 lowercase letters, digits or dashes, not starting with `prebit`) and a public `https://` `url`. See [App proxy](https://docs.prebit.in/docs/app-proxy). |
| `webhooks` | Short topic names (24 are available). An unknown topic fails review. See [Webhooks](https://docs.prebit.in/docs/webhooks) for the list |
| `webhook_url` | Required when `webhooks` is not empty. A public `https://` address; every subscribed topic is posted there, signed with your client secret |
| `network_origins` | Each entry must be a safe public `https://` origin — **a `connect-src` allowlist only, never an executable-script allowlist** |
| `navigation_hosts` | Hostnames (`wa.me`, `*.your-app.com`) your blocks and embeds may send shoppers to without a "leaving this store" prompt. See [Extension Runtime](https://docs.prebit.in/docs/extension-runtime#opening-links) |
| `billing` | `"external"` (default) or `"prebit"` — see [Billing](https://docs.prebit.in/docs/billing) |
| `price` | Required, must be positive, if `billing = "prebit"` |
| `compatibility.sdk` / `.cli` | Informational today — not enforced by the review scanner, but a template/tool can warn on a mismatch |

<Callout type="warn">
  `network_origins` is a sandbox fetch-destination allowlist ONLY. It is
  never treated as permission to load executable JavaScript from that
  origin — every reviewed extension asset must be self-contained. See
  [Review Process](https://docs.prebit.in/docs/review-process).
</Callout>

## Submitting

<Tabs items="['CLI', 'Manual API call']">
  <Tab value="CLI">
    ```bash
    prebit build .      # parses + scans locally, stages dist/
    prebit publish .    # re-checks, then submits
    ```
  </Tab>

  <Tab value="Manual API call">
    ```bash
    curl -X POST https://admin.prebit.in/api/developer/orgs/$ORG_ID/apps/$APP_ID/releases \
      -H "Authorization: Bearer $PREBIT_CLI_TOKEN" \
      -H "Content-Type: application/json" \
      -d '{
        "manifestToml": "...",
        "assets": [{ "path": "entry.js", "content": "..." }]
      }'
    ```
  </Tab>
</Tabs>

The submission runs the full automated scan **synchronously** — a
submission with any blocking error is rejected outright, never stored as
"pending." See [Review Process](https://docs.prebit.in/docs/review-process) for exactly what's
checked. A successful submission still needs **manual** review
(permissions, screenshots, pricing) before it can be approved and
installed by merchants.

## Versioning

Every `AppRelease` is immutable — a version can't be edited in place, only
superseded by a new submission with a higher semver `version`. Submitting
the same `version` twice is rejected (`409`).

When a release is approved, every store that has your app moves to it at
once: its webhook topics and `webhook_url`, app proxy, blocks and embeds all
take effect, and stores whose blocks or embeds changed get their theme
rebuilt. Granted permissions don't change. To get more, list them in
`optional_permissions` and [ask the store](https://docs.prebit.in/docs/oauth#asking-for-more-permissions-later),
or send the merchant through [OAuth](https://docs.prebit.in/docs/oauth) again.

## Signing (optional until your org registers a key)

If your `DeveloperOrganization` has registered a publisher signing key,
every submission must include a valid `publisherSignature` or it's
rejected. Orgs without a registered key yet skip this check.

```ts
import { buildReleaseSignaturePayload, signPayload } from "@prebit/sdk";
import crypto from "crypto";

const manifestHash = crypto.createHash("sha256").update(manifestToml, "utf8").digest("hex");
const payload = buildReleaseSignaturePayload(manifestHash, assetContentHashes);
const publisherSignature = signPayload(privateKeyPem, payload);
```

`prebit publish --private-key <path>` does this for you.
