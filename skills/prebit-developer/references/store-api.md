<!-- Copied from https://docs.prebit.in/llms.mdx/docs/store-api/content.md by scripts/sync-references.mjs. -->

# Store API

Use the Store API when you want your own software to work with one store: keep
stock in step with your warehouse, pull orders into a report, or push products
from a spreadsheet. You need one access token and nothing else.

Building something many merchants will install? Make an
[app](https://docs.prebit.in/docs/getting-started) instead.

## 1. Create a token

In the store's dashboard, open **Settings → API access**. Give the token a name,
choose what it can use, and copy it. It is shown once.

Give it only what it needs. Names, phone numbers, emails and addresses are left
out of every answer unless you turn on **Customer contact details**.

Then set it where your program runs:

```bash
PREBIT_ACCESS_TOKEN=prebit_live_...
```

<Callout type="warn" title="Keep it on a server">
  Anyone with the token can use it. Don't put it in a website, a mobile app or a
  public GitHub project. If it gets out, turn it off in Settings → API access and
  make a new one.
</Callout>

## 2. Make a call

<Tabs items="['Node', 'curl', 'Python', 'PHP']">
  <Tab value="Node">
    ```bash
    npm install @prebit/sdk
    ```

    ```ts
    import { Prebit } from "@prebit/sdk";

    const prebit = new Prebit(); // reads PREBIT_ACCESS_TOKEN

    for await (const order of prebit.orders.list({ updatedSince: "2026-12-01" })) {
      console.log(order.orderNumber, order.totalAmount / 100);
    }
    ```
  </Tab>

  <Tab value="curl">
    ```bash
    curl "https://admin.prebit.in/api/platform/v1/orders?updated_since=2026-12-01&limit=200" \
      -H "Authorization: Bearer $PREBIT_ACCESS_TOKEN"
    ```
  </Tab>

  <Tab value="Python">
    ```bash
    pip install prebit
    ```

    ```python
    from prebit import Prebit

    prebit = Prebit()  # reads PREBIT_ACCESS_TOKEN

    for order in prebit.orders.list(updated_since="2026-12-01"):
        print(order["orderNumber"], order["totalAmount"] / 100)
    ```
  </Tab>

  <Tab value="PHP">
    ```bash
    composer require prebit/prebit-php
    ```

    ```php
    use Prebit\Prebit;

    $prebit = new Prebit(); // reads PREBIT_ACCESS_TOKEN

    foreach ($prebit->orders->list(updatedSince: '2026-12-01') as $order) {
        echo $order['orderNumber'], ' ', $order['totalAmount'] / 100, "\n";
    }
    ```
  </Tab>
</Tabs>

The three packages do the same things and have the same methods. Any other
language works too. Most can also generate a client from the
[OpenAPI description](https://admin.prebit.in/api/platform/v1/openapi.json), and
AI coding tools can read it directly.

## Example: set stock by SKU

Send up to 100 changes in one call. `stock` sets the number. `change` adds to it,
or takes away with a minus, and counts orders placed at the same moment.

<Tabs items="['Node', 'curl', 'Python', 'PHP']">
  <Tab value="Node">
    ```ts
    const { data } = await prebit.inventory.update([
      { sku: "TEE-M", stock: 12 },
      { sku: "TEE-L", change: -1 },
    ]);
    for (const item of data) if (!item.ok) console.error(item.sku, item.code, item.error);
    ```
  </Tab>

  <Tab value="curl">
    ```bash
    curl -X POST "https://admin.prebit.in/api/platform/v1/inventory" \
      -H "Authorization: Bearer $PREBIT_ACCESS_TOKEN" \
      -H "Content-Type: application/json" \
      -H "Idempotency-Key: $(uuidgen)" \
      -d '{ "items": [{ "sku": "TEE-M", "stock": 12 }, { "sku": "TEE-L", "change": -1 }] }'
    ```
  </Tab>

  <Tab value="Python">
    ```python
    result = prebit.inventory.update([{"sku": "TEE-M", "stock": 12}, {"sku": "TEE-L", "change": -1}])
    for item in result["data"]:
        if not item["ok"]:
            print(item["sku"], item["code"], item["error"])
    ```
  </Tab>

  <Tab value="PHP">
    ```php
    $result = $prebit->inventory->update([['sku' => 'TEE-M', 'stock' => 12], ['sku' => 'TEE-L', 'change' => -1]]);
    foreach ($result['data'] as $item) {
        if (!$item['ok']) echo $item['sku'], ' ', $item['code'], ' ', $item['error'], "\n";
    }
    ```
  </Tab>
</Tabs>

Each item is on its own. One that can't be done says why, and the others still go
through, so look at `ok` for every item.

| `code` | Why nothing changed |
| --- | --- |
| `invalid_item` | Something in the item is wrong. `error` says what |
| `not_found` | No product or variant in this store has that SKU or id |
| `sku_not_unique` | More than one has this SKU. Send `productId` and `variantId` instead |
| `variant_needed` | The product has variants. Send `variantId` too |
| `pack` | A pack shares its single's stock. Change the single |
| `not_tracked` | `change` on a product that doesn't count its stock. Send `stock` first |
| `not_enough_stock` | `change` would take it below 0. `stock` is what is there |
| `listed_twice` | The same product or variant is in the list already |

`stock` replaces the number, so an order placed at the same moment can be
overwritten. Set only what changed. A store can make 30 of these calls a minute.

## Example: mark an order as fulfilled

This does the same as **Mark as fulfilled** in the dashboard: the order moves to
fulfilled, and the customer gets the store's shipping email with the tracking
link. The token needs the **Fulfillment** permission.

<Tabs items="['Node', 'curl', 'Python', 'PHP']">
  <Tab value="Node">
    ```ts
    await prebit.fulfillments.create(orderId, {
      trackingNumber: "1234567890",
      trackingCarrier: "Delhivery",
      trackingUrl: "https://www.delhivery.com/track/package/1234567890",
    });
    ```
  </Tab>

  <Tab value="curl">
    ```bash
    curl -X POST "https://admin.prebit.in/api/platform/v1/orders/$ORDER_ID/fulfillments" \
      -H "Authorization: Bearer $PREBIT_ACCESS_TOKEN" \
      -H "Content-Type: application/json" \
      -H "Idempotency-Key: ship-$ORDER_ID" \
      -d '{ "trackingNumber": "1234567890", "trackingCarrier": "Delhivery" }'
    ```
  </Tab>

  <Tab value="Python">
    ```python
    prebit.fulfillments.create(order_id, {
        "trackingNumber": "1234567890",
        "trackingCarrier": "Delhivery",
        "trackingUrl": "https://www.delhivery.com/track/package/1234567890",
    })
    ```
  </Tab>

  <Tab value="PHP">
    ```php
    $prebit->fulfillments->create($orderId, [
        'trackingNumber' => '1234567890',
        'trackingCarrier' => 'Delhivery',
        'trackingUrl' => 'https://www.delhivery.com/track/package/1234567890',
    ]);
    ```
  </Tab>
</Tabs>

* **Everything or a part.** Without `lineItems` it ships all that is left. To ship
  a part, send `lineItems: [{ productId, variantId, quantity }]`. `GET /orders/{id}/fulfillments`
  lists the shipments, and what is left in `remaining`.
* **No email.** Send `notifyCustomer: false`.
* **Tracking later.** Ship with `notifyCustomer: false`, then send the tracking to
  `PATCH /orders/{id}/fulfillments/{fulfillmentId}` with `notifyCustomer: true`.
  The email goes out once, with the tracking in it.
* **It arrived.** `POST .../fulfillments/{fulfillmentId}/deliver` marks it
  delivered. Cash on delivery isn't recorded as collected: do that in the dashboard.
* **A mistake.** `POST .../fulfillments/{fulfillmentId}/cancel` makes the items
  ready to ship again. The customer isn't told.

Orders that are cancelled, refunded or returned, not confirmed, or not fully paid
are refused with `422` and a `code`. So is shipping more than what is left.

## Adding customers

`POST /customers` with at least an `email` adds a customer, like **Add customer** in
the dashboard. The token needs write access to customers. Nothing is sent to them,
and an email that is a customer already is refused with `409`.

## Webhooks

Instead of asking "any new orders?" every minute, let Prebit tell your server.
Add its address in **Settings → API access → Webhooks**, choose the events, and
copy the signing secret. It is shown once. **Send a test** shows at once whether
your server answers, and **Recent deliveries** shows what was sent for 30 days.

Your software can also add one itself. The token needs the **Webhooks** permission:

<Tabs items="['Node', 'curl', 'Python', 'PHP']">
  <Tab value="Node">
    ```ts
    const hook = await prebit.webhooks.create({
      url: "https://example.com/prebit",
      topics: ["order.created", "inventory.updated"],
    });
    console.log(hook.secret); // only shown now: save it
    ```
  </Tab>

  <Tab value="curl">
    ```bash
    curl -X POST "https://admin.prebit.in/api/platform/v1/webhooks" \
      -H "Authorization: Bearer $PREBIT_ACCESS_TOKEN" \
      -H "Content-Type: application/json" \
      -H "Idempotency-Key: $(uuidgen)" \
      -d '{ "url": "https://example.com/prebit", "topics": ["order.created"] }'
    ```
  </Tab>

  <Tab value="Python">
    ```python
    hook = prebit.webhooks.create({"url": "https://example.com/prebit", "topics": ["order.created"]})
    print(hook["secret"])  # only shown now: save it
    ```
  </Tab>

  <Tab value="PHP">
    ```php
    $hook = $prebit->webhooks->create(['url' => 'https://example.com/prebit', 'topics' => ['order.created']]);
    echo $hook['secret']; // only shown now: save it
    ```
  </Tab>
</Tabs>

### What arrives

A `POST` with ids, never with names or contact details. Ask the API for the rest,
for example `GET /orders/{id}` with `aggregate.id`.

```json
{
  "deliveryId": "0b6e...",
  "eventId": "6774...:created",
  "eventName": "commerce.order.created.v1",
  "schemaVersion": 1,
  "occurredAt": "2026-12-24T12:00:00.000Z",
  "storeId": "...",
  "aggregate": { "type": "order", "id": "6774..." },
  "source": "storefront",
  "test": false
}
```

Check that it came from Prebit before you use it. Take the body exactly as it
arrived, before parsing it:

<Tabs items="['Node', 'Python', 'PHP']">
  <Tab value="Node">
    ```ts
    import { verifyPrebitWebhookSignature } from "@prebit/sdk";

    app.post("/prebit", express.raw({ type: "application/json" }), (req, res) => {
      const real = verifyPrebitWebhookSignature({
        webhookSecret: process.env.PREBIT_WEBHOOK_SECRET!,
        timestamp: req.header("x-prebit-timestamp") ?? "",
        rawBody: req.body.toString("utf8"),
        signatureHex: req.header("x-prebit-signature") ?? "",
      });
      if (!real) return res.sendStatus(401);
      res.sendStatus(200); // answer first, then do the work
      const event = JSON.parse(req.body.toString("utf8"));
    });
    ```
  </Tab>

  <Tab value="Python">
    ```python
    from prebit import verify_webhook_signature

    real = verify_webhook_signature(
        webhook_secret=os.environ["PREBIT_WEBHOOK_SECRET"],
        timestamp=request.headers.get("x-prebit-timestamp"),
        raw_body=request.get_data(),
        signature=request.headers.get("x-prebit-signature"),
    )
    ```
  </Tab>

  <Tab value="PHP">
    ```php
    $body = file_get_contents('php://input');
    $real = Prebit\Webhook::verify(
        getenv('PREBIT_WEBHOOK_SECRET'),
        $_SERVER['HTTP_X_PREBIT_TIMESTAMP'] ?? null,
        $body,
        $_SERVER['HTTP_X_PREBIT_SIGNATURE'] ?? null,
    );
    ```
  </Tab>
</Tabs>

In any other language: `X-Prebit-Signature` is the hex HMAC-SHA256 of
`<X-Prebit-Timestamp>.<body>` with your secret. Refuse anything older than 5 minutes.

### What you can hear about

| Topic | When | A token needs |
| --- | --- | --- |
| `order.created` | An order is placed, prepaid or cash on delivery. Once per order | `read_orders` |
| `order.paid` | The money came in. For cash on delivery, when it is collected | `read_orders` |
| `order.confirmed` | An order is placed that isn't paid yet: cash on delivery, or a draft to be paid later | `read_orders` |
| `order.updated` | Items, address, a shipment or a refund changed | `read_orders` |
| `order.fulfilled` | Everything in it has shipped | `read_orders` |
| `order.cancelled` | An order is cancelled | `read_orders` |
| `refund.created` | A refund is made | `read_orders` |
| `fulfillment.updated` | A courier reports a new status | `read_orders` |
| `return.created`, `return.updated` | A return or exchange starts, or moves on | `read_orders` |
| `product.updated` | A product is added or changed | `read_products` |
| `inventory.updated` | Stock changes by hand or over the API. What an order takes comes with the order | `read_products` |
| `collection.updated` | A collection changes | `read_collections` |
| `customer.updated`, `customer.subscribed` | A customer changes or confirms their choice about marketing emails | `read_customers` |
| `checkout.started`, `checkout.updated` | A shopper gives their contact details, or changes the checkout | `read_checkouts` and `read_customer_pii` |

### Rules

* **Answer with any 2xx within 15 seconds.** Anything else, also a redirect, is
  tried again: up to 8 times in about two hours. After 3 days without one success
  the webhook is turned off and the store's owner is told.
* **An event can arrive twice, and not always in order.** Its `eventId` stays the
  same. Remember it and skip repeats.
* **A token's webhook** hears only what the token may read, and not about what the
  token changed itself. It stops when the token does.
* **The address** must be public and start with `https://`. A store can have 20.
* Webhooks can be missed when your server is down for long. Now and then, also ask
  for what changed with `updated_since`.

## Good to know

**Money.** Product prices are in the main unit: `499` is ₹499. Order, customer
and checkout amounts are in the smallest unit: `49900` is ₹499. Their names end
in `Amount`.

**Which orders count.** The list has orders nobody has paid for yet. Skip
`status: "pending"` when you add up sales.

**Limits.** A token can make 100 to 400 calls a minute, depending on the store's
plan. Settings → API access shows yours. All of a store's tokens together get
three times that. Past it you get `429`, with the seconds
to wait in `Retry-After`. Our packages do the waiting for you.

**Writes happen once.** Every write needs an `Idempotency-Key`: any text that is
new for each write. If a call fails halfway, send it again with the same key and
it won't happen twice. Our packages do this for you.

**Tokens end with their maker's access.** When you remove someone from the store,
or take away their admin role, the tokens they made stop working. Make tokens
your software depends on from the owner's account.

**Errors** look the same everywhere: `{ "error", "code", "requestId" }`. See
[Errors](https://docs.prebit.in/docs/errors).

**Orders can be read, tagged and fulfilled**, not edited, cancelled or refunded,
for now.

Every call and field is in the [reference](https://docs.prebit.in/docs/store-api-reference).
