<!-- Copied from https://docs.prebit.in/llms.mdx/docs/oauth/content.md by scripts/sync-references.mjs. -->

# OAuth

Prebit is the **authorization server**. Your app's backend is the OAuth
**client**. The flow is standard authorization-code + PKCE (`S256` only —
`plain` is rejected), with a merchant's browser as the user-agent.

```
Merchant browser          Prebit (auth server)          Your server
     |  1. redirected to consent screen  |                    |
     |----------------------------------->                    |
     |  2. approves install              |                    |
     |----------------------------------->                    |
     |  3. redirect to your redirect_uri?code=...&state=...    |
     |---------------------------------------------------------->
     |                                    |  4. POST /oauth/token
     |                                    <----------------------
     |                                    |  5. access_token + refresh_token
     |                                    ----------------------->
```

## 1. Build the authorization URL

<Tabs items="['SDK', 'Manual']">
  <Tab value="SDK">
    ```ts
    import { generatePkcePair, buildAuthorizationUrl } from "@prebit/sdk";

    const { codeVerifier, codeChallenge } = generatePkcePair();
    const state = crypto.randomUUID();

    const authorizeUrl = buildAuthorizationUrl({
      baseUrl: "https://admin.prebit.in",
      clientId: "...",
      redirectUri: "https://your-app.example.com/oauth/callback",
      scopes: ["read_products", "write_products"],
      codeChallenge,
      state,
    });
    // Store codeVerifier server-side (session/signed cookie/short-lived row
    // keyed by `state`) — you need it again in step 3.
    ```
  </Tab>

  <Tab value="Manual">
    ```
    GET https://admin.prebit.in/api/platform/oauth/authorize
      ?client_id=...
      &redirect_uri=https://your-app.example.com/oauth/callback
      &scope=read_products+write_products
      &code_challenge=...
      &code_challenge_method=S256
      &state=...
    ```

    Generate the PKCE pair yourself:

    ```ts
    import crypto from "crypto";
    const codeVerifier = crypto.randomBytes(32).toString("base64url");
    const codeChallenge = crypto.createHash("sha256").update(codeVerifier).digest("base64url");
    ```
  </Tab>
</Tabs>

| Param | Required | Notes |
| --- | --- | --- |
| `client_id` | yes | From your `PartnerApp` registration |
| `redirect_uri` | yes | Must be an **exact** match to a registered redirect URI |
| `scope` | yes | Space-separated. Capped to what your app's `PartnerApp.requestedScopes` declares |
| `code_challenge` | yes | PKCE challenge (`S256`) |
| `code_challenge_method` | yes | Must be `S256` |
| `state` | recommended | Echoed back verbatim on redirect; use for CSRF protection |

## 2. Merchant approves

The merchant (with `ADMIN`+ store access) approves on Prebit's own consent
screen. You don't implement this step.

## 3. Receive the authorization code

Prebit redirects to your `redirect_uri`:

```
GET https://your-app.example.com/oauth/callback?code=<opaque code>&state=<your state>
```

The code is single-use and short-lived (5-minute TTL). Verify `state`
matches before proceeding.

## 4. Exchange the code for tokens

<Tabs items="['SDK', 'curl']">
  <Tab value="SDK">
    ```ts
    import { exchangeAuthorizationCode } from "@prebit/sdk";

    const tokens = await exchangeAuthorizationCode({
      baseUrl: "https://admin.prebit.in",
      code,
      codeVerifier,
      redirectUri: "https://your-app.example.com/oauth/callback",
      clientId: "...",
      clientSecret: "...",
    });
    ```
  </Tab>

  <Tab value="curl">
    ```bash
    curl -X POST https://admin.prebit.in/api/platform/oauth/token \
      -H "Content-Type: application/json" \
      -d '{
        "grant_type": "authorization_code",
        "code": "...",
        "code_verifier": "...",
        "redirect_uri": "https://your-app.example.com/oauth/callback",
        "client_id": "...",
        "client_secret": "..."
      }'
    ```
  </Tab>
</Tabs>

Response:

```json
{
  "access_token": "...",
  "refresh_token": "...",
  "token_type": "bearer",
  "expires_in": 900,
  "scope": "read_products write_products",
  "mode": "offline"
}
```

`scope` is the **granted** set, which may be a subset of what you
requested — always trust this field.

Errors: `400` with `error: "invalid_request"` (missing fields), `400` with
`error: "invalid_grant"` (bad/expired/reused code, or PKCE mismatch),
`401` with `error: "invalid_client"` (bad client id/secret).

## 5. Refresh an expired access token

```ts
import { refreshAccessToken } from "@prebit/sdk";

const tokens = await refreshAccessToken({
  baseUrl: "https://admin.prebit.in",
  refreshToken,
  clientId: "...",
  clientSecret: "...",
});
```

Same response shape as step 4. Refresh tokens **rotate** — store the new
one from every response.

## Asking for more permissions later

Install with the permissions your app needs on day one. Ask for the rest
when a merchant turns on the feature that needs them, like Shopify's
optional scopes.

1. List them in your manifest:

   ```toml
   optional_permissions = ["read_customer_pii", "write_orders"]
   ```

2. Ask the store, with a short reason the merchant sees:

   ```http
   POST /api/platform/v1/scopes/requests
   Authorization: Bearer <access token>
   Content-Type: application/json

   { "scopes": ["write_orders"], "reason": "To mark COD orders confirmed on WhatsApp" }
   ```

   You get `202` while the merchant hasn't answered, or `200` if every
   scope was already granted. Asking again while a request is open adds to
   that request.

3. A store admin approves or declines it on the **Apps** page. Once
   approved, the new permissions work with the tokens you already hold.
   You don't need new ones.

4. Read where things stand with `GET /api/platform/v1/scopes`:

   ```json
   { "data": { "granted": ["read_orders", "write_orders"], "optional": ["read_customer_pii", "write_orders"], "pendingRequest": null } }
   ```

   Or subscribe to `app.scopes_updated`, sent to your installation when an
   ask is approved or a permission is given back.

To give back an optional permission you no longer need, call
`DELETE /api/platform/v1/scopes/<scope>`. Permissions your app installed with
can't be given back this way.

An optional `read_customer_pii` follows the same rules as a required one:
your release must subscribe to the [privacy webhooks](https://docs.prebit.in/docs/webhooks#privacy-webhooks),
and Prebit must have approved your
[protected customer data](https://docs.prebit.in/docs/authentication#protected-customer-data)
request before a merchant can approve it.

## Revoking a token

```ts
import { revokeToken } from "@prebit/sdk";

await revokeToken({ baseUrl: "https://admin.prebit.in", token, clientId: "...", clientSecret: "..." });
```

Always resolves `{"ok":true}` for a well-formed request, even if the token
was already revoked or unknown (RFC 7009 semantics) — this is *your*
opt-in cleanup, distinct from the merchant clicking "Uninstall," which
revokes tokens automatically without you calling anything.

## Redirect URI rules

Exact, pre-registered HTTPS URL — no wildcard or partial-path matching.

## What happens on uninstall

When a merchant uninstalls your app, Prebit revokes all tokens
immediately, stops future webhook/job deliveries, deletes
[Extension Storage](https://docs.prebit.in/docs/extension-storage), and cancels any active
`billing:"prebit"` subscription. Build your app so a `403 "Installation is
not active"` response is handled as "this merchant uninstalled," not
retried forever.

## A full working example

[`prebit-examples/oauth-example`](https://docs.prebit.in/docs/example-apps) is this entire flow,
end to end, in one runnable file — including the local callback server.
