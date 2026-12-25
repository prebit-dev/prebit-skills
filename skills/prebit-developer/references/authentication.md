<!-- Copied from https://docs.prebit.in/llms.mdx/docs/authentication/content.md by scripts/sync-references.mjs. -->

# Authentication

Every Partner API v1 request authenticates the same way:

```
Authorization: Bearer <access_token>
```

There is no query-string token mode — bearer header only. An app's access
token identifies **one installation** (one app, installed
on one store), never a whole developer org or a whole app across every
store it's installed on.

## Where the token comes from

An app gets its access token from the [OAuth](https://docs.prebit.in/docs/oauth) token endpoint when a
merchant installs it.

Connecting one store to your own software? You don't need an app. The merchant
makes a token in Settings → API access: see the [Store API](https://docs.prebit.in/docs/store-api).

<Callout type="info" title="Not the same as a CLI login token">
  `prebit login`'s personal access token (`prcli_...`) authenticates *you*
  (a developer) to the Developer Portal's own management routes
  (submitting releases, reading health). It is a completely different
  credential from the per-installation OAuth `access_token` your app uses
  to call Partner API v1 on a merchant's behalf. See [CLI](https://docs.prebit.in/docs/cli).
</Callout>

## What a request is authorized against

Every request is checked against **two independent things**, both drawn
from your specific installation's granted state — never from what your
app merely *requested* at manifest-submission time:

* **Scopes** gate data access — e.g. `read_products`, `write_products`,
  `read_orders`, `write_orders` (an order's note and tags),
  `write_fulfillments` (ship orders, which emails customers), `read_checkouts`
  (checkouts and abandoned carts), `read_customers`, `read_customer_pii`,
  `read_collections`, `write_collections`, `read_store`.
  Asking for `read_customer_pii` means you must also handle the
  [privacy webhooks](https://docs.prebit.in/docs/webhooks#privacy-webhooks), and Prebit must
  approve your [protected customer data](#protected-customer-data) request.
* **Capabilities** gate runtime privileges, independent of data access:

  | Capability                    | Grants                                                                                                                        |
  | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
  | `can_register_background_job` | Register an app-triggered ("sync now") background job                                                                         |
  | `can_schedule_job`            | Register a cron-scheduled job                                                                                                 |
  | `can_use_event_subscribe`     | Subscribe to webhook topics                                                                                                   |
  | `can_write_extension_storage` | Read/write [Extension Storage](https://docs.prebit.in/docs/extension-storage)                                                                       |
  | `can_use_billing_api`         | Use `billing = "prebit"`                                                                                                      |
  | `can_provide_payments`        | Act as a payment gateway at checkout. Granted only by Prebit; see [Payment & Delivery Partner Apps](https://docs.prebit.in/docs/provider-apps)      |
  | `can_provide_shipping`        | Act as a courier or print-on-demand partner. Granted only by Prebit; see [Delivery Partner Apps](https://docs.prebit.in/docs/delivery-partner-apps) |

A merchant can grant your app fewer scopes/capabilities than you requested
in your manifest — always check the granted set (returned as `scope` on
the token response), never assume you have everything you asked for.

## Protected customer data

`read_customer_pii` gives your app shoppers' names, emails, phone numbers
and addresses. Before stores can install your app with it, tell Prebit why
you need that data:

1. In the Developer Portal, open your app and go to **Customer data**.
2. Choose which fields you use (name, email, phone, address), say what your
   app does with them and how long you keep them, and confirm that you
   handle the privacy webhooks.
3. Select **Send for review**. Prebit approves the request or sends it back
   with a note saying what to change.

Until the request is approved, an install that asks for `read_customer_pii`
is refused at the consent screen. There is one exception: members of your
own developer organisation can install the app on their own stores while
you build and test it.

If you edit an approved request, it goes back to review. Stores that
already installed your app keep their access while it's reviewed.

## Every request passes through one authorization layer

Internally, every Partner API v1 route calls a single function —
the **Platform Kernel** — before doing anything else. This is what
actually enforces the rules above, and it's also what:

* **Rate-limits** your installation: a flat 100 requests / 60-second
  rolling window per installation today (deliberately simple for a
  handful of curated partners; a per-endpoint cost-weighted budget is the
  planned evolution). Exceeding it returns `429`. There is currently no
  `X-RateLimit-*` response header — build your own backoff on `429` rather
  than polling a quota header that doesn't exist.
* **Rejects a non-active installation** — if the merchant uninstalled your
  app or it was suspended, every call returns `403`, even with an
  otherwise-valid token.
* **Logs every call**, which is what powers App Health (uptime/error-rate
  visible to the merchant) and what drives automatic capability revocation
  if your app's error rate breaches a threshold.

## Error responses

| Status | Body | Cause |
| --- | --- | --- |
| 401 | `{"error":"Missing bearer token"}` | No `Authorization` header |
| 401 | `{"error":"Invalid or expired access token"}` | Token doesn't verify, or is expired/revoked |
| 403 | `{"error":"This installation was not granted the \"<scope>\" scope"}` | Missing scope |
| 403 | `{"error":"Installation is not active"}` | Uninstalled/suspended |
| 403 | `{"error":"This installation was not granted the \"<capability>\" capability"}` | Missing capability |
| 429 | `{"error":"Rate limit exceeded — retry after a short backoff"}` | Over the rolling-window limit |

## Token modes: offline vs. online

Every installation's tokens are one of two modes, chosen at install time:

* **Offline** — a service-account-style token for background jobs,
  scheduled jobs, and webhook-driven writes with no live staff session
  behind them. Audit entries attribute these to `"{AppName} (automated)"`.
* **Online** — represents a specific staff member's in-app action. Audit
  entries attribute to `"{AppName}"` without the "(automated)" suffix.

Most backend integrations only need offline tokens.
