<!-- Copied from https://docs.prebit.in/llms.mdx/docs/embedded-apps/content.md by scripts/sync-references.mjs. -->

# Embedded apps

An embedded app has its own page inside the Prebit dashboard. A merchant opens
**Apps**, clicks **Open** next to your app, and your page loads in a frame
under a Prebit header. They configure your app without leaving Prebit.

You provide one thing: an **App URL**. Prebit loads it in the frame and passes a
signed **session token** that tells you which store, which installation and
which staff member is looking.

## 1. Set your App URL

Developer Portal → your app → **Overview** → **App URL**. It must be a public
`https://` address. To try it from your own machine, put your local server
behind a tunnel (for example `cloudflared tunnel` or `ngrok`) and use the
tunnel's https address.

The App URL takes effect at once for every store that has your app installed.
Clear the field to remove the **Open** button.

## 2. Allow Prebit to frame your page

Browsers refuse to show a page in a frame unless the page allows it. Send this
header on your App URL and on every page the frame moves to:

```
Content-Security-Policy: frame-ancestors https://admin.prebit.in
```

Don't send `X-Frame-Options: DENY` or `SAMEORIGIN` on those pages. If the frame
stays blank, check these two headers first.

## 3. Read the first request

The frame opens your App URL with four query parameters added. Any query string
your App URL already has is kept.

```
https://your-app.com/prebit?store=lewerks&installation=6750...&embedded=1&id_token=eyJhbGciOi...
```

| Parameter | Meaning |
| --- | --- |
| `store` | The store's handle |
| `installation` | Your installation id on this store, the same id your webhooks carry |
| `embedded` | Always `1` inside the dashboard |
| `id_token` | The session token |

Don't trust `store` or `installation` on their own: anyone can type a URL.
Read them from the verified token.

## 4. Verify the session token

The token is a JWT signed with **HS256 using your app's client secret**. Check
the signature, check that `aud` is your client id, and check that the token
hasn't expired.

| Claim | Meaning |
| --- | --- |
| `iss` | `https://admin.prebit.in` |
| `aud` | Your app's client id |
| `sub` | The staff member's account id |
| `store` | The store's id |
| `store_handle` | The store's handle |
| `installation` | Your installation id on this store |
| `role` | The staff member's role: `OWNER`, `ADMIN`, `EDITOR` or `VIEWER` |
| `jti` | A unique id for this token |
| `iat`, `nbf`, `exp` | Issued at, valid from, expires at (one minute after `iat`) |

```ts
import jwt from "jsonwebtoken";

export function verifyPrebitSession(token: string) {
  return jwt.verify(token, process.env.PREBIT_CLIENT_SECRET!, {
    algorithms: ["HS256"],
    audience: process.env.PREBIT_CLIENT_ID,
    issuer: "https://admin.prebit.in",
    clockTolerance: 5,
  }) as { sub: string; store: string; store_handle: string; installation: string; role: string };
}
```

Every staff member who can open the dashboard can open your app, including
`VIEWER`s. Use `role` to decide what each person may change. For example, let
only `OWNER` and `ADMIN` change billing.

<Callout type="info" title="A session token is not an API token">
  The session token only proves who is looking at your screen. To call the
  Partner API, use the installation's access token from [OAuth](https://docs.prebit.in/docs/oauth),
  looked up by the token's `installation` claim.
</Callout>

## 5. Get a fresh token for each request

Tokens last one minute, so don't keep them in cookies. Browsers often block
cookies inside frames anyway. Ask the dashboard for a new token whenever your
page calls your backend, and send it in a header:

```ts
function getSessionToken(): Promise<string> {
  return new Promise((resolve, reject) => {
    const requestId = crypto.randomUUID();
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== "https://admin.prebit.in") return;
      const msg = event.data;
      if (msg?.type !== "prebit:session-token" || msg.requestId !== requestId) return;
      window.removeEventListener("message", onMessage);
      msg.token ? resolve(msg.token) : reject(new Error(msg.error ?? "No session token"));
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "prebit:session-token:request", requestId }, "https://admin.prebit.in");
  });
}

const res = await fetch("/api/settings", {
  headers: { Authorization: `Bearer ${await getSessionToken()}` },
});
```

The dashboard answers only messages that come from your frame and from the
origin of your App URL. A page your frame moved to on another origin gets no
answer.

## What the frame can and can't do

The frame is sandboxed. Your page can run scripts, submit forms, open popups
and new tabs, download files and show `alert` and `confirm`. It can't
navigate the dashboard itself, so links that should leave Prebit need
`target="_blank"`.

The header above the frame has **Open in new tab**. That opens your App URL in
its own tab with a new token, for screens that need the full window. Outside
the frame there's no parent to answer token requests. Exchange the first token
for your own login session there.
