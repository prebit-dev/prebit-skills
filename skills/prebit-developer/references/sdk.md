<!-- Copied from https://docs.prebit.in/llms.mdx/docs/sdk/content.md by scripts/sync-references.mjs. -->

# SDK

`@prebit/sdk` is the official Node SDK (Node 18 or later). It has two clients:

* **`Prebit`** for one store's own software, with a token the merchant makes in
  Settings → API access. Start with the [Store API guide](https://docs.prebit.in/docs/store-api).
* **`PrebitPartnerClient`** for [apps](https://docs.prebit.in/docs/getting-started) that merchants
  install, with OAuth/PKCE helpers, webhook signature verification and the
  checks `prebit publish` runs. The rest of this page is about it.

```bash
npm install @prebit/sdk
```

```ts
import { PrebitPartnerClient } from "@prebit/sdk";

const client = new PrebitPartnerClient({
  baseUrl: "https://admin.prebit.in",
  accessToken: process.env.PREBIT_ACCESS_TOKEN!,
});

const { store } = await client.getStore();
await client.createProduct({ name: "Coffee Mug", price: 499 }, crypto.randomUUID());
```

For one store's software in another language there are `prebit` for Python (3.10 or
later) and `prebit/prebit-php` for PHP (8.1 or later). See the
[Store API guide](https://docs.prebit.in/docs/store-api).

## `PrebitPartnerClient`

| Method | Endpoint |
| --- | --- |
| `getStore()` | `GET /store` |
| `listProducts(cursor?, limit?)` | `GET /products` |
| `createProduct(input, idempotencyKey)` | `POST /products` |
| `updateProduct(id, input, idempotencyKey)` | `PATCH /products/:id` |
| `deleteProduct(id, idempotencyKey)` | `DELETE /products/:id` |
| `setInventory(id, params, idempotencyKey)` | `PATCH /products/:id/inventory` |
| `listCollections(cursor?, limit?)` | `GET /collections` |
| `getCollection(id)` | `GET /collections/:id` |
| `createCollection(input, idempotencyKey)` | `POST /collections` |
| `updateCollection(id, input, idempotencyKey)` | `PATCH /collections/:id` |
| `deleteCollection(id, idempotencyKey)` | `DELETE /collections/:id` |
| `listOrders(cursor?, limit?)` | `GET /orders` |
| `listCustomers(cursor?, limit?)` | `GET /customers` |
| `getExtensionData(namespace, key)` | `GET /app-data/:namespace?key=` |
| `listExtensionData(namespace)` | `GET /app-data/:namespace` |
| `putExtensionData(namespace, key, value, ttlSeconds?)` | `PUT /app-data/:namespace` |
| `deleteExtensionData(namespace, key)` | `DELETE /app-data/:namespace?key=` |

Full request/response shapes: see each resource's own API reference page.

This client has no methods for single products, orders and customers, checkouts,
returns or `updated_since`. `Prebit` has them all, and takes an app's access
token too: `new Prebit({ accessToken })`. It also waits at the limit and tries
again for you.

## Every write needs an idempotency key

```ts
await client.createProduct({ name: "Mug", price: 499 }, crypto.randomUUID());
```

The key is a **required parameter**, deliberately not auto-generated
internally: the whole point is that a *retry* of the same logical
operation reuses the *same* key so the server replays instead of
double-executing. Generate one per logical operation, reuse it across
retries of that same attempt — see
[Errors, Pagination & Idempotency](https://docs.prebit.in/docs/errors).

## OAuth helpers

```ts
import {
  generatePkcePair,
  buildAuthorizationUrl,
  exchangeAuthorizationCode,
  refreshAccessToken,
  revokeToken,
} from "@prebit/sdk";
```

See [OAuth](https://docs.prebit.in/docs/oauth) for the full flow these back.

## Webhook verification

```ts
import { verifyPrebitWebhookSignature } from "@prebit/sdk";

const valid = verifyPrebitWebhookSignature({
  webhookSecret,
  timestamp: req.headers["x-prebit-timestamp"],
  rawBody,
  signatureHex: req.headers["x-prebit-signature"],
});
```

See [Webhooks](https://docs.prebit.in/docs/webhooks).

## Manifest / review-scan tooling

```ts
import { parseManifest, scanSubmission } from "@prebit/sdk";
```

This is what `prebit-cli`'s `validate`/`build`/`publish` run locally,
mirrored from new-frontend's own server-side modules — "a CLI that lies
about what passes review is worse than none." See
[Publishing & Manifest](https://docs.prebit.in/docs/publishing) and
[Review Process](https://docs.prebit.in/docs/review-process).
