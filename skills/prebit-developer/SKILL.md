---
name: prebit-developer
description: Build software that works with Prebit stores. Use when the user wants to connect a store to their own system (stock, orders, shipping, customers), write a script or integration with the Prebit Store API or @prebit/sdk, build a Prebit app that merchants install (OAuth, webhooks, prebit.app.toml, app blocks, dashboard screens), or build a custom storefront in Next.js with @prebit/boron. For changing a store's theme or .bit files, use prebit-theme instead.
license: MIT
compatibility: Needs Node.js 20.9 or newer for the starters. The Store API itself works from any language.
---

# Building on Prebit

Prebit is an online store platform. There are three different things to build, with different packages and different keys. **Choose first. Mixing them up is the most common mistake.**

| The user wants to | Build | Package | Key |
|---|---|---|---|
| Connect **one store** to their own system: stock, orders, reports, shipping | A script or service using the **Store API** | `@prebit/sdk` (`Prebit`) for Node, `prebit` for Python, `prebit/prebit-php` for PHP, or plain HTTP | A token from the store's Settings → API access |
| Offer something **many merchants install** | An **app** | `@prebit/sdk` (`PrebitPartnerClient`, OAuth helpers), started with `npx create-prebit-app` | Client ID and secret, then one access token per store |
| Replace the shop website with **their own Next.js site** | A **Boron storefront** | `@prebit/boron`, started with `npx create-boron-app` | None. Only the store's public id |
| Change how the existing shop **looks** | A theme, not covered here | The `prebit-theme` skill | |

If it isn't clear, ask one question: "Is this for one store, or for many merchants to install?" For one store, don't build an app.

The package names, methods and fields here are Prebit's own. **If you are not sure of one, read the reference file below before you write it. Do not guess, and do not copy Shopify's names.**

## Never

- Never ask the user to paste a token or secret into the chat, and never print, log or commit one. Say which environment variable it goes in.
- Never put a token or a client secret in browser code, a mobile app or a `NEXT_PUBLIC_` variable.
- Never test writes on a live store without asking. A new product goes on sale at once unless you send `isActive: false`. Marking an order as fulfilled emails the customer unless you send `notifyCustomer: false`.
- Never invent products, prices, stock, reviews or customers to fill a page.

## One store: the Store API

```bash
npm install @prebit/sdk
```

```ts
import { Prebit } from "@prebit/sdk";

const prebit = new Prebit(); // reads PREBIT_ACCESS_TOKEN

for await (const order of prebit.orders.list({ updatedSince: "2026-12-01" })) {
  if (order.status === "pending") continue; // not placed yet
  console.log(order.orderNumber, order.totalAmount / 100);
}

const { data } = await prebit.inventory.update([{ sku: "TEE-M", stock: 12 }]);
for (const item of data) if (!item.ok) console.error(item.sku, item.error);
```

The merchant makes the token themselves in **Settings → API access**. Tell them exactly which permissions to tick, and no more.

Python (`pip install prebit`) and PHP (`composer require prebit/prebit-php`) have the same client with the same methods, in each language's own style: [references/store-api.md](references/store-api.md) has examples. In any other language, call `https://admin.prebit.in/api/platform/v1` with `Authorization: Bearer <token>`. The OpenAPI file is at `/api/platform/v1/openapi.json` there.

To hear about new orders, use a webhook instead of asking every minute: [references/store-api.md](references/store-api.md).

## An app

```bash
npx create-prebit-app my-app
```

1. The user creates a developer organisation and an app in the Developer Portal (`https://admin.prebit.in/developers`), and puts the client ID and secret in `.env.local`.
2. The starter has the install flow (`app/api/oauth`) and a webhook address (`app/api/webhooks`). It has no database: **save each store's tokens yourself**, and never send them to the browser.
3. Refresh tokens change on every refresh. Save the new one each time, or the store is cut off.
4. Declare permissions, webhook topics, `webhook_url` and blocks in `prebit.app.toml`. Ask for as little as possible. `read_customer_pii` also needs the three privacy webhooks and Prebit's approval.
5. Check with `prebit build`. `prebit publish` sends it for review: only when the user asks for it.

An app can also have a screen in the merchant's dashboard, blocks that merchants place on their pages, and pages on the store's own domain. See the table below.

New apps are open to selected partners for now, so say this before the user plans a launch.

## A Boron storefront

```bash
npx create-boron-app my-store
```

Put the store's id in `NEXT_PUBLIC_PREBIT_STORE_ID`. The starter has home, collection, product and cart pages.

- **Read on the server** with `getProduct`, `getProducts` and `getCollection` from `@prebit/boron/server`. Don't fetch products from the browser.
- **Change the cart** with the actions in `@prebit/boron/actions`, or `useCart()` in a client component.
- **Checkout is Prebit's.** Call `useCheckout().initiate()`. Don't build a payment form.
- **Keep `proxy.ts`, `<AnalyticsProvider>` and `<CartProvider>`.** Without them the merchant's visitor numbers and cart stop working.
- **Not there yet:** search and customer accounts. `useCustomer()` throws an error. Say so instead of faking it.

This is Next.js 16: `params` and `searchParams` are promises, and `middleware.ts` is called `proxy.ts`.

## What usually goes wrong

- **Rupees and paise.** Product prices are in the main unit: `499` is ₹499. Order, customer and checkout amounts from the API are in paise: `49900` is ₹499. Boron's cart is already in rupees.
- **`discountedPrice` is not the sale price.** `price` is what the shopper pays. `discountedPrice` is the higher price shown crossed out, and `0` means none.
- **A product with sizes needs a `variantId`** to be added to a cart or to have its stock changed.
- **Counting orders nobody placed.** Skip `status: "pending"` when adding up sales.
- **`stock` or `change`.** `stock` replaces the number and can overwrite an order placed at that moment. `change: -1` counts with it.
- **Writing twice.** Every write needs an `Idempotency-Key`. The `Prebit` client sends one by itself. With plain HTTP or `PrebitPartnerClient`, make one per action and use the same one when you try again.
- **Webhook signatures.** Check them on the raw body, before parsing. An app's webhooks are signed with its **client secret**. A webhook made in Settings → API access has its own secret.
- **Webhooks come twice, or in the wrong order.** Remember the `eventId`, answer 200 first, and then do the work. The message holds ids only, so ask the API for the details.
- **Too many calls.** On `429`, wait the seconds in `Retry-After`. The `Prebit` client does it for you.
- **SDK 0.1.0.** It calls addresses that don't exist. Use 0.2.0 or newer.

## Before you say it works

Run the type check, then make one real read, such as `prebit.store.get()`, or open a real product page. If the user hasn't set the key yet, say it hasn't been tested against their store.

## Reference

Read the one you need, not all of them.

| File | Read it before |
|---|---|
| [references/store-api.md](references/store-api.md) | connecting one store: token, stock, fulfilment, webhooks, limits |
| [references/store-api-reference.md](references/store-api-reference.md) | using a call or field you haven't checked. Long: search it for the name |
| [references/sdk.md](references/sdk.md) | choosing between `Prebit` and `PrebitPartnerClient` |
| [references/errors.md](references/errors.md) | handling errors, pages and repeated writes |
| [references/authentication.md](references/authentication.md) | choosing permissions, or using customers' personal details |
| [references/oauth.md](references/oauth.md) | the install flow and refreshing tokens |
| [references/webhooks.md](references/webhooks.md) | an app's webhooks and the privacy topics |
| [references/publishing.md](references/publishing.md) | writing `prebit.app.toml` |
| [references/review-process.md](references/review-process.md) | sending an app for review |
| [references/embedded-apps.md](references/embedded-apps.md) | a screen inside the merchant's dashboard |
| [references/app-blocks.md](references/app-blocks.md) | blocks that merchants place on their pages |
| [references/extension-runtime.md](references/extension-runtime.md) | code that runs in the shop: what `runtime.*` can do |
| [references/app-proxy.md](references/app-proxy.md) | pages on the store's own domain |
| [references/boron-getting-started.md](references/boron-getting-started.md) | setting up a storefront |
| [references/boron-server.md](references/boron-server.md) | reading products and collections, caching |
| [references/boron-client.md](references/boron-client.md) | cart and checkout in the browser |
| [references/boron-components.md](references/boron-components.md) | `Product`, `VariantSelector`, `Img`, `Money`, `Pagination` |
| [references/boron-actions.md](references/boron-actions.md) | cart changes that work without JavaScript |
| [references/boron-analytics.md](references/boron-analytics.md) | visitor tracking, the Meta pixel, cookie consent |

These files are copies of the public docs. The newest version is at `https://docs.prebit.in`, and `https://docs.prebit.in/llms.txt` lists every page.
