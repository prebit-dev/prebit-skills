<!-- Copied from https://docs.prebit.in/llms.mdx/docs/app-proxy/content.md by scripts/sync-references.mjs. -->

# App proxy

An app proxy puts part of your app on the store's own domain. A shopper opens
`https://store.com/apps/track-order/1022`, and Prebit forwards the request to
your server, signed, and sends your response back to the shopper. They never
see your domain.

Use it for storefront pages (track an order, notify me when back in stock, a
loyalty page) and for endpoints the store's own pages call with `fetch`.

## 1. Declare it in your manifest

```toml
[app_proxy]
subpath = "track-order"
url     = "https://your-app.com/prebit/proxy"
```

* `subpath`: 2 to 40 lowercase letters, digits or dashes. Subpaths that start
  with `prebit` are reserved.
* `url`: a public `https://` address on your server.

The proxy goes live on a store when the merchant installs a release that
declares it. If two installed apps ask for the same subpath, the app installed
first keeps it.

## 2. What your server receives

The rest of the path after `/apps/<subpath>` is added to your `url`, and the
shopper's query string is kept:

```
https://store.com/apps/track-order/1022?ref=email
→ https://your-app.com/prebit/proxy/1022?ref=email&store=lewerks&logged_in_customer_id=6750…&path_prefix=%2Fapps%2Ftrack-order&timestamp=1765032000&signature=4c68…
```

| Parameter | Meaning |
| --- | --- |
| `store` | The store's handle |
| `logged_in_customer_id` | The signed-in shopper's id, or empty when nobody is signed in |
| `path_prefix` | `/apps/<subpath>` |
| `timestamp` | Unix seconds when Prebit sent the request |
| `signature` | HMAC-SHA256, hex. See below |

The method (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`) and request body
are forwarded, up to 1 MB. So are these headers: `Accept`, `Accept-Language`,
`Content-Type`, `User-Agent`, `If-None-Match` and `If-Modified-Since`.
`X-Forwarded-For` holds the shopper's IP address and `X-Forwarded-Host` the
store's domain.

The shopper's cookies and `Authorization` header are **never** forwarded.

## 3. Verify the signature

The signature uses the same scheme as Shopify's app proxy. Existing verifiers
work as they are; just read `store` where Shopify sends `shop`.

1. Parse the query string and decode the values.
2. Remove `signature`.
3. Turn each parameter into `name=value`. Join a repeated parameter's values
   with `,` (`extra=1&extra=2` becomes `extra=1,2`).
4. Sort those strings and join them with nothing in between.
5. HMAC-SHA256 the result with your app's **client secret**, hex-encoded, and
   compare it with `signature` in constant time.

```ts
import { createHmac, timingSafeEqual } from "crypto";

export function verifyProxyRequest(url: URL, clientSecret: string): boolean {
  const signature = url.searchParams.get("signature") ?? "";
  const names = [...new Set(url.searchParams.keys())].filter((n) => n !== "signature");
  const message = names
    .map((n) => `${n}=${url.searchParams.getAll(n).join(",")}`)
    .sort()
    .join("");
  const expected = createHmac("sha256", clientSecret).update(message).digest("hex");
  const timestamp = Number(url.searchParams.get("timestamp"));
  const fresh = Math.abs(Date.now() / 1000 - timestamp) < 300;
  return fresh && signature.length === expected.length && timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}
```

Reject requests older than a few minutes. A valid signature only proves the
request came through Prebit. Before you show a shopper's data, also check that
`logged_in_customer_id` owns it.

## 4. What the shopper gets back

Your status code and body, with these headers: `Content-Type`,
`Content-Disposition`, `Content-Language`, `Location`, `ETag`,
`Last-Modified`, `X-Robots-Tag` and `Content-Security-Policy`.

* Redirects are passed to the shopper's browser, not followed.
* `Set-Cookie` is dropped: your app can't set cookies on the merchant's domain.
* Responses are never cached (`Cache-Control: private, no-store`), because one
  may be for a signed-in shopper.
* Your response is shown as you send it, without the store's theme around it.
* Prebit waits 10 seconds. A server that doesn't answer in time, or can't be
  reached, gives the shopper a short "not available right now" page.

A store with a password, or one that's offline, shows its usual locked page
instead of your proxy.
