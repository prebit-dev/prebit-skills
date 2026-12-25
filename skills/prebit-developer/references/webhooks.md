<!-- Copied from https://docs.prebit.in/llms.mdx/docs/webhooks/content.md by scripts/sync-references.mjs. -->

# Webhooks

This page is about apps that many stores install. For your own store's software,
see [Webhooks in the Store API guide](https://docs.prebit.in/docs/store-api#webhooks): the messages and
the signature are the same.

## Subscribing to a topic

Declare topics in your manifest's `webhooks` array and the address to send
them to in `webhook_url` (see [Publishing & Manifest](https://docs.prebit.in/docs/publishing)):

```toml
webhooks    = ["order.created", "product.updated"]
webhook_url = "https://your-app.com/prebit/webhooks"
```

Every store that installs a release with these lines gets its events posted
to `webhook_url`, signed with your app's **client secret**. Each delivery
says which store and installation it is for, so one endpoint serves every
store. `webhook_url` must be a public `https://` address.

Review rejects a release that subscribes to a topic not in the table below,
or lists topics without a `webhook_url`.

### Topic → domain event mapping

| Manifest topic | Domain event |
| --- | --- |
| `order.created` | `commerce.order.created.v1` |
| `order.updated` | `commerce.order.updated.v1` |
| `order.paid` | `commerce.order.paid.v1` |
| `order.confirmed` | `commerce.order.confirmed.v1` |
| `order.fulfilled` | `commerce.order.fulfilled.v1` |
| `order.cancelled` | `commerce.order.cancelled.v1` |
| `refund.created` | `commerce.refund.created.v1` |
| `customer.created` | `commerce.customer.created.v1` |
| `customer.updated` | `commerce.customer.updated.v1` |
| `customer.subscribed` | `commerce.customer.subscribed.v1` |
| `product.updated` | `catalog.product.updated.v1` |
| `collection.updated` | `catalog.collection.updated.v1` |
| `inventory.updated` | `inventory.updated.v1` |
| `checkout.started` | `commerce.checkout.started.v1` |
| `checkout.updated` | `commerce.checkout.updated.v1` |
| `checkout.completed` | `commerce.checkout.completed.v1` |
| `fulfillment.updated` | `commerce.fulfillment.updated.v1` |
| `return.created` | `commerce.return.created.v1` |
| `return.updated` | `commerce.return.updated.v1` |
| `app.uninstalled` | `app.uninstalled.v1` |
| `app.scopes_updated` | `app.scopes_updated.v1` |
| `customer.data_request` | `privacy.customer.data_request.v1` |
| `customer.redact` | `privacy.customer.redact.v1` |
| `store.redact` | `privacy.store.redact.v1` |

That is all 24. A topic not in this table fails review, so a misspelled topic
is caught before you ship.

* `order.created` comes once for every order that is really placed, prepaid or
  cash on delivery, next to `order.paid` or `order.confirmed`.
* `customer.created` isn't sent yet.
* `inventory.updated` comes when stock is changed by hand or over the API, not
  when an order takes stock.

### `app.uninstalled`

Subscribe to `app.uninstalled` to learn when a merchant removes your app,
when Prebit removes it for an unpaid subscription, or when your app
disconnects itself. Stop billing and messaging that store, and delete what
you hold for it.

```toml
webhooks = ["order.created", "app.uninstalled"]
```

* It goes only to the installation that was removed, signed with that
  client secret like every other delivery.
* By the time it arrives your access token is already revoked, so don't
  call the API in response.
* `aggregate` is `{ "type": "installation", "id": "<installationId>" }`.
* Failed deliveries are retried. A retry that comes after the merchant
  reinstalled your app is dropped, so you never hear "uninstalled" for a
  store that has you installed.
* It is opt-in: an app that doesn't list the topic never receives it.

## Privacy webhooks

Three topics let a merchant act on a shopper's privacy rights through your
app. **If your manifest asks for `read_customer_pii`, you must subscribe to
all three**, or the submission is rejected.

```toml
webhooks = ["customer.data_request", "customer.redact", "store.redact"]
```

| Topic | When | What you do |
| --- | --- | --- |
| `customer.data_request` | The merchant presses **Request data from apps** on a customer's page | Send the merchant what you hold about that shopper. |
| `customer.redact` | 5 days after the merchant presses **Erase personal data**, if they didn't cancel it | Delete what you hold about that shopper within 30 days, unless the law makes you keep it. |
| `store.redact` | 48 hours after your app is uninstalled | Delete what you hold for that store. |

Privacy deliveries carry a `privacy` object next to the usual fields:

```json
{
  "eventName": "privacy.customer.redact.v1",
  "storeId": "...",
  "aggregate": { "type": "privacy_request", "id": "674f..." },
  "privacy": {
    "kind": "customer.redact",
    "requestId": "674f...",
    "requestedAt": "2026-12-05T10:00:00.000Z",
    "customer": { "id": "65aa...", "email": "a@example.com", "phone": "+919999999999" },
    "orderIds": ["65b1...", "65b2..."]
  }
}
```

* `customer.id` is the id you see in the Customers API and customer
  webhooks, or `null` when the store has no customer record for this
  shopper (a guest who only checked out).
* `email` and `phone` are included only if your installation was granted
  `read_customer_pii`.
* `orderIds` lists the shopper's placed orders, up to 250. For
  `customer.redact` the list is taken when the 5 days end, so it includes
  orders placed during the wait.
* `customer.redact` arrives at the same moment Prebit erases its own copy:
  the shopper's name, email, phone and street address are removed from
  their customer record and orders. Orders, amounts and tax invoices stay.
  After that, the Customers API and order webhooks show the shopper as
  "Redacted customer" with an address ending in `@redacted.invalid`.
* The request keeps the shopper's email and phone for 30 days so your
  retries still carry them, then removes them too.
* `store.redact` has `"privacy": { "kind": "store.redact" }` and an
  `aggregate` of `{ "type": "installation" }`. It is only delivered while
  your app is still uninstalled. If the merchant reinstalls within 48 hours,
  it isn't sent.
* Answer `200` once you have accepted the request. Doing the work later is
  fine.

<Callout type="warn">
  No `product.deleted` / `collection.deleted` topic exists yet — deletes
  don't notify subscribed apps. Deliberately deferred (see
  [Products](https://docs.prebit.in/docs/products)), not silently dropped.
</Callout>

## Verifying a delivery

Every delivery carries these headers:

| Header | Meaning |
| --- | --- |
| `X-Prebit-Delivery-Id` | Unique per delivery attempt — stable across retries of the same attempt |
| `X-Prebit-Event-Id` | The producer event's own id |
| `X-Prebit-Timestamp` | Unix ms, part of the signed payload |
| `X-Prebit-Store-Id` | The store the event happened on |
| `X-Prebit-Signature` | `HMAC-SHA256(clientSecret, "${timestamp}.${rawBody}")`, hex |

```ts
import { verifyPrebitWebhookSignature } from "@prebit/sdk";

const valid = verifyPrebitWebhookSignature({
  webhookSecret: process.env.PREBIT_CLIENT_SECRET!, // your app's client secret
  timestamp: req.headers["x-prebit-timestamp"],
  rawBody,                 // the EXACT raw request body — parse AFTER verifying, not before
  signatureHex: req.headers["x-prebit-signature"],
});
if (!valid) return res.status(401).end();
```

<Callout type="error" title="Always fail closed">
  A signature is rejected if it's missing, malformed, mismatched, **or**
  older than 5 minutes — the timestamp is part of what's signed
  specifically so a captured-and-replayed-later payload fails even with a
  valid signature for its original moment.
</Callout>

## Payload shape

```json
{
  "deliveryId": "...",
  "eventId": "...",
  "eventName": "catalog.product.updated.v1",
  "schemaVersion": 1,
  "occurredAt": "2026-07-23T12:00:00.000Z",
  "storeId": "...",
  "aggregate": { "type": "product", "id": "..." },
  "source": "admin",
  "test": false
}
```

The payload is intentionally thin — a pointer (`aggregate.type`/`.id`), not
a full resource snapshot. Fetch the current state via the relevant list
endpoint if you need more than the pointer.

## Retries and delivery guarantees

Delivery is retried with backoff on failure (network error, non-2xx, or a
redirect — redirects are never followed): up to 8 tries in about two hours,
each with 15 seconds to answer. A delivery ID is stable across
retry attempts of the *same* enqueued row, so your own receiver-side
dedup can key on `deliveryId` safely.

## Loop prevention

If *your* installation's own write caused an event (e.g. you called
`createProduct`), that delivery is skipped **for your installation only**
— you never get an echo of your own write. Every *other* app subscribed to
the same topic still receives it normally. There's no way to opt into
receiving your own echo; if you need to know your own write succeeded, use
the API response itself, not a webhook.

## Endpoint requirements

Your `webhook_url` must be an exact HTTPS URL. Redirects are refused. The
address is checked again immediately before every send, so a host that
starts pointing at a private address stops receiving.

Rotating your client secret in the Developer Portal changes the key for
every delivery from then on. Retries of older deliveries are signed again
with the new secret.

The `webhook_url` a store uses comes from the release it has installed.
When a newer release is approved, every store moves to it, along with its
new `webhook_url` and topics.

## A full working example

[`prebit-examples/webhook-listener`](https://docs.prebit.in/docs/example-apps) is a minimal HTTP
server doing exactly the verification above, with nothing else in the way.
