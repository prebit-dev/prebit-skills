<!-- Copied from https://docs.prebit.in/llms.mdx/docs/errors/content.md by scripts/sync-references.mjs. -->

# Errors, Pagination & Idempotency

## Error envelope

Every error response is JSON with a matching HTTP status:

```json
{ "error": "This token doesn't have the write_products permission", "code": "missing_permission", "requestId": "req_5f2c..." }
```

`code` stays the same when the wording of `error` changes, so act on `code`.
Quote `requestId` when you ask us for help. Every answer also has it in the
`X-Request-Id` header.

| `code` | What to do |
| --- | --- |
| `missing_token`, `invalid_token`, `token_expired` | Send a working token in the `Authorization` header |
| `missing_permission` | Use a token with that permission |
| `store_closed` | The store is closed. Nothing works until it opens again |
| `apps_only` | Only apps from the App Store can call this |
| `invalid_request` | Fix the request. `error` says what is wrong |
| `not_found` | There is nothing with that id in this store |
| `idempotency_key_missing`, `idempotency_key_reused` | See [Idempotency](#idempotency) |
| `request_in_progress` | The same request is still running. Send it again after `Retry-After` seconds |
| `conflict` | Something else changed the order at the same moment. Send it again |
| `order_closed`, `order_not_ready`, `nothing_to_ship`, `quantity_too_high` | The order can't be shipped like this. See [Fulfillments](https://docs.prebit.in/docs/orders-customers#fulfillments) |
| `rate_limited` | Wait `Retry-After` seconds |
| `internal_error` | Our fault. Try again |

Some routes add extra fields on top:

```json
{ "error": "Manifest validation failed", "issues": ["version: version must be semver (x.y.z)"] }
{ "error": "Review scan rejected this submission", "issues": [...], "warnings": [...] }
```

## Standard status codes

| Status | Meaning |
| --- | --- |
| 400 | Malformed request (bad JSON, invalid id, missing required field) |
| 401 | Missing/invalid/expired bearer token |
| 403 | Missing scope/capability, or installation not active |
| 404 | Resource not found (or store not found — tenancy is derived from your token, never the request) |
| 409 | `Idempotency-Key` reused with a different request body, or the same request is still running |
| 422 | Semantically invalid (e.g. an order that can't be shipped, a plan limit reached, an Extension Storage quota exceeded) |
| 429 | Rate limit exceeded |

## Pagination

Every list endpoint uses cursor pagination:

```
GET /api/platform/v1/products?cursor=<lastId>&limit=<n>
```

* `limit` — default 50, max 200.
* Response shape: `{ "<resource>": [...], "nextCursor": "<id>" | null }`.
* The cursor is simply the last row's own id (ascending sort) — not an
  opaque token. There's no promise of cursor opacity as part of the
  contract.

```ts
let cursor: string | undefined;
do {
  const { products, nextCursor } = await client.listProducts(cursor, 200);
  // ...process products
  cursor = nextCursor ?? undefined;
} while (cursor);
```

## Idempotency

Every write (`POST`/`PATCH`/`DELETE`) requires an `Idempotency-Key` header.

```ts
await client.createProduct({ name: "Mug", price: 499 }, crypto.randomUUID());
```

```bash
curl -X POST .../products -H "Idempotency-Key: 6b1f2b1a-..." -d '{...}'
```

Behavior:

* **Fresh key** → runs the handler, stores the result.
* **Repeated key, same request body** → replays the stored response,
  doesn't re-run the handler. Safe to retry a dropped connection.
* **Repeated key while the first is still running** → waits a few seconds for
  its result, then answers `409` with `request_in_progress`.
* **Repeated key, different request body** → rejected with `409`
  (`idempotency_key_reused`). Leaving the header out is a `400`
  (`idempotency_key_missing`). A body
  mismatch on an existing key is a client bug, not a legitimate retry.
* **`409` with `conflict`, a `422`, or any `5xx`** → the key is free again. Send the same
  request with it and the handler runs.
* Records expire after 24 hours.

<Callout type="warn" title="Generate one key per logical operation, not one per call">
  The whole point of the header is that a *retry* of the same operation
  reuses the *same* key. If you generate a fresh UUID on every call
  (including retries), you get zero idempotency protection — you've just
  added an unused header. Generate the key once per logical write, and
  reuse it across your own retry attempts of that exact write.
</Callout>

## Rate limiting

An app gets 100 calls a minute for each store it is installed in. A store's own
token gets 100 to 400, depending on the store's plan, and all of a store's tokens
together get three times that. Every answer says where
you stand:

| Header | |
| --- | --- |
| `X-RateLimit-Limit` | Calls allowed each minute |
| `X-RateLimit-Remaining` | Calls left now |
| `X-RateLimit-Reset` | Seconds until the count starts again |
| `Retry-After` | On a `429`: seconds to wait |
