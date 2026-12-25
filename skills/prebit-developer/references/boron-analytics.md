<!-- Copied from https://docs.prebit.in/llms.mdx/docs/boron/analytics/content.md by scripts/sync-references.mjs. -->

# analytics

Boron ships two different tracking mechanisms because the two things
they track have two different trust requirements — one runs in your
app's `proxy.ts`, the other runs in the browser.

## `proxy.ts` — page views and sessions

`/api/store/{storeId}/track` (Prebit's real, existing traffic endpoint —
the same one every Prebit storefront's dashboard reads geo/device/
referrer/UTM/session data from) is designed to be called by whatever
server owns the visitor-facing cookie, not by an arbitrary browser — it
isn't CORS-open for a third-party origin. Since a Boron app can be
[hosted anywhere](https://docs.prebit.in/docs/boron/getting-started#host-anywhere), that server
is your own app, in your own `proxy.ts` (Next.js 16's renamed
`middleware.ts` convention):

```ts
// proxy.ts
import { trackPageView } from "@prebit/boron/server";

export const proxy = trackPageView;

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/).*)"],
};
```

`trackPageView()` sets a sliding-window session cookie (`sid`, 30 minutes,
httpOnly — plus a `sid_public` non-httpOnly mirror the client-side pieces
below read), then fire-and-forgets the page-view to Prebit along with
geo-relevant headers (IP, user agent) and, on a new session only,
referrer/UTM/landing-page attribution. Never throws, never blocks the
real response.

## `<AnalyticsProvider>` — heartbeat, Web Vitals, and page\_view for adapters

Mount once, near `<CartProvider>`:

```tsx
// app/layout.tsx
import { CartProvider, AnalyticsProvider } from "@prebit/boron/client";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html>
      <body>
        <AnalyticsProvider>
          <CartProvider>{children}</CartProvider>
        </AnalyticsProvider>
      </body>
    </html>
  );
}
```

This starts three things, all direct browser calls (unlike page-view
tracking above, `/heartbeat` and `/vitals` are already CORS-enabled for
any origin, so no proxy route is needed):

* **Heartbeat** — a `POST /heartbeat` every 60s while the tab is visible
  (paused via the Page Visibility API), keeping the dashboard's live-
  visitor count accurate for someone who opens a page and just stays on
  it.
* **Web Vitals** — LCP/INP/CLS reported via the real
  [`web-vitals`](https://www.npmjs.com/package/web-vitals) package,
  `fetch(..., { keepalive: true })` (deliberately not `sendBeacon` — it
  always attaches ambient cookies with no way to opt out, which turns
  this endpoint's uncredentialed, wildcard-CORS response into a silently
  blocked request).
* **`page_view` on the event bus** (see below) on every route change —
  for third-party pixel/analytics adapters that need a client-side
  signal, distinct from the proxy's own page-view write.

### Cookie consent and server-side events

If your storefront has its own cookie banner, have it set
`window.PREBIT_CONSENT = { required, analytics, marketing }` (booleans) and
dispatch a `prebit:consent` window event whenever the choice changes.
`<AnalyticsProvider>` posts that state with the cart's attribution, and
Prebit then holds back the server-side Meta Conversions API events
(needs `marketing`) and Google Analytics events (needs `analytics`) for
shoppers who were asked (`required: true`) and didn't agree. With no
`window.PREBIT_CONSENT`, nothing changes: events are sent as before. The
Meta pixel in the browser is yours to gate; the provider doesn't hold it
back.

## `track()` / `subscribe()` — the business-event bus

```ts
import { track, subscribe } from "@prebit/boron/client";
```

Auto-fired for you: `product_view` (from `<Product>`, on mount),
`add_to_cart` (from `useCart().add`), `checkout_started` (from
`useCheckout().initiate`), `page_view` (from `<AnalyticsProvider>`, on
every route change). Fire anything else yourself:

```ts
track("purchase", {
  event_id: order.id, // the order id, so Meta pairs it with Prebit's server-side Purchase
  value: order.total,
  currency: "INR",
  // catalogItemId is each line's id in your Meta catalog; productId/variantId are used if it's missing.
  items: order.items.map((i) => ({ catalogItemId: i.catalogItemId, quantity: i.quantity, price: i.unitPrice })),
});
track("newsletter_signup", { source: "footer" });
```

<Callout type="info" title="purchase is never auto-fired">
  Only your own order-confirmation page knows the order actually
  happened — call `track('purchase', { event_id, ... })` there once
  payment is confirmed. Passing `event_id` also gets you automatic
  exactly-once dedup (via `sessionStorage`) so a refreshed confirmation
  page can't double-count it.
</Callout>

`subscribe(name, callback)` wires up an adapter — same shape
`new-frontend`'s embedded `prebit.analytics` object uses for its Meta
Pixel subscriber:

```ts
subscribe("purchase", (name, props) => {
  myAnalyticsTool.log(name, props);
});
```

## Meta Pixel — built in, opt-in

Set `NEXT_PUBLIC_PREBIT_META_PIXEL_ID` and `<AnalyticsProvider>` loads the
pixel and forwards these events automatically:

| Event | Sent to Meta as | Content ids |
| --- | --- | --- |
| `page_view` | `PageView` | — |
| `product_view` | `ViewContent` | the product id, as a product group |
| `add_to_cart` | `AddToCart` | the line's catalog item id |
| `checkout_started` | `InitiateCheckout` | the cart's catalog item ids |
| `purchase` | `Purchase` | the order's catalog item ids |

Content ids match the item ids in your Meta catalog, so catalog ads can
match these events to products. `InitiateCheckout` and `Purchase` use the
cart token and order id as event ids, so Meta merges them with the
matching server-side events Prebit sends. A Buy Now checkout's
`InitiateCheckout` comes from the server only.

`<AnalyticsProvider>` also links the visitor's Meta browser ids (`_fbp`,
`_fbc`) and campaign parameters to their cart, so those server-side events
can be matched to the right person. Leave the env var unset and nothing
pixel-related loads at all.
