<!-- Copied from https://docs.prebit.in/llms.mdx/docs/store-api-reference/content.md by scripts/sync-references.mjs. -->

# Store API reference

All addresses start with `https://admin.prebit.in/api/platform/v1`. New here? Read the [Store API guide](https://docs.prebit.in/docs/store-api) first.
The same information for tools is in the [OpenAPI description](https://admin.prebit.in/api/platform/v1/openapi.json).

## Store

### Get the store

```http
GET /store
```

* Permission: `read_store`
* Answer: `200` with `store` ([Store](#store-object))

## Products

### List products

```http
GET /products
```

* Permission: `read_products`
* Query: `cursor`, `limit`, `updated_since`
* Answer: `200` with `products` (list of [Product](#product-object)), `nextCursor`

### Create a product

```http
POST /products
```

Only name is required. It goes on sale straight away unless you send isActive: false.

* Permission: `write_products`
* Body: [ProductInput](#productinput-object), with an `Idempotency-Key` header
* Answer: `201` with `data` ([Product](#product-object))

### Get a product

```http
GET /products/{id}
```

* Permission: `read_products`
* Answer: `200` with `data` ([Product](#product-object)), `piiIncluded`

### Change a product

```http
PATCH /products/{id}
```

Send only what changes. Lists such as variants, media and tags are replaced whole. To change stock alone, use the inventory call.

* Permission: `write_products`
* Body: [ProductInput](#productinput-object), with an `Idempotency-Key` header
* Answer: `200` with `data` ([Product](#product-object))

### Delete a product

```http
DELETE /products/{id}
```

This can't be undone. Send isActive: false to hide it instead.

* Permission: `write_products`
* Needs an `Idempotency-Key` header
* Answer: `200` with `ok`

### Set stock

```http
PATCH /products/{id}/inventory
```

Sets the number, it doesn't add to it. An order placed at the same moment can be overwritten.

* Permission: `write_products`
* Body: [InventoryInput](#inventoryinput-object), with an `Idempotency-Key` header
* Answer: `200` with `data` ([InventoryLevel](#inventorylevel-object))

### Change many stock levels

```http
POST /inventory
```

Up to 100 items, each on its own: one that fails doesn't stop the others, and the answer is still 200, so check failed. A store can make 30 of these calls a minute.

* Permission: `write_products`
* Body: [InventoryUpdate](#inventoryupdate-object), with an `Idempotency-Key` header
* Answer: `200` with `data` (list of [InventoryResult](#inventoryresult-object)), `updated`, `failed`

## Collections

### List collections

```http
GET /collections
```

* Permission: `read_collections`
* Query: `cursor`, `limit`
* Answer: `200` with `collections` (list of [Collection](#collection-object)), `nextCursor`

### Create a collection

```http
POST /collections
```

Only title is required.

* Permission: `write_collections`
* Body: [CollectionInput](#collectioninput-object), with an `Idempotency-Key` header
* Answer: `201` with `data` ([Collection](#collection-object))

### Get a collection

```http
GET /collections/{id}
```

* Permission: `read_collections`
* Answer: `200` with `data` ([Collection](#collection-object))

### Change a collection

```http
PATCH /collections/{id}
```

Send only what changes. productIds is replaced whole.

* Permission: `write_collections`
* Body: [CollectionInput](#collectioninput-object), with an `Idempotency-Key` header
* Answer: `200` with `data` ([Collection](#collection-object))

### Delete a collection

```http
DELETE /collections/{id}
```

Its products stay. This can't be undone.

* Permission: `write_collections`
* Needs an `Idempotency-Key` header
* Answer: `200` with `ok`

### List a collection's products

```http
GET /collections/{id}/products
```

* Permission: `read_collections` and `read_products`
* Query: `cursor`, `limit`
* Answer: `200` with `products` (list of [Product](#product-object)), `nextCursor`

## Orders

### List orders

```http
GET /orders
```

Oldest first. Includes orders nobody has paid for yet (status pending).

* Permission: `read_orders`
* Query: `cursor`, `limit`, `updated_since`
* Answer: `200` with `orders` (list of [Order](#order-object)), `nextCursor`

### Get an order

```http
GET /orders/{id}
```

* Permission: `read_orders`
* Answer: `200` with `data` ([Order](#order-object)), `piiIncluded`

### Change an order's note and tags

```http
PATCH /orders/{id}
```

* Permission: `write_orders`
* Body: [OrderUpdate](#orderupdate-object), with an `Idempotency-Key` header
* Answer: `200` with `data` ([OrderAnnotation](#orderannotation-object))

### List an order's shipments

```http
GET /orders/{id}/fulfillments
```

* Permission: `read_orders`
* Answer: `200` with `fulfillments` (list of [Fulfillment](#fulfillment-object)), `remaining` (list of [RemainingItem](#remainingitem-object))

### Mark an order as fulfilled

```http
POST /orders/{id}/fulfillments
```

Ships everything that is left, or the lineItems you send, like Mark as fulfilled in the dashboard. The customer gets the store's shipping email unless you send notifyCustomer: false. Refused with 422 when the order is cancelled, refunded, returned, not confirmed or not fully paid, or when less is left than you ask for.

* Permission: `write_fulfillments`
* Body: [FulfillmentInput](#fulfillmentinput-object), with an `Idempotency-Key` header
* Answer: `201` with `data` ([Fulfillment](#fulfillment-object))

### Change a shipment's tracking

```http
PATCH /orders/{id}/fulfillments/{fulfillmentId}
```

Not for a shipment booked through a courier app: the courier sets its tracking.

* Permission: `write_fulfillments`
* Body: [FulfillmentUpdate](#fulfillmentupdate-object), with an `Idempotency-Key` header
* Answer: `200` with `data` ([Fulfillment](#fulfillment-object))

### Cancel a shipment

```http
POST /orders/{id}/fulfillments/{fulfillmentId}/cancel
```

Its items can be shipped again. The order itself isn't cancelled. A shipment booked through a courier app is cancelled with the courier too, and refused when the courier says no. A delivered one can't be cancelled.

* Permission: `write_fulfillments`
* Answer: `200` with `data` ([Fulfillment](#fulfillment-object))

### Mark a shipment delivered

```http
POST /orders/{id}/fulfillments/{fulfillmentId}/deliver
```

Like Mark delivered in the dashboard. Asking again changes nothing. A cancelled shipment is refused. It doesn't record cash on delivery as collected.

* Permission: `write_fulfillments`
* Answer: `200` with `data` ([Fulfillment](#fulfillment-object))

### Get a return

```http
GET /returns/{id}
```

* Permission: `read_orders`
* Answer: `200` with `data` ([Return](#return-object))

## Customers

### List customers

```http
GET /customers
```

* Permission: `read_customers`
* Query: `cursor`, `limit`, `updated_since`
* Answer: `200` with `customers` (list of [Customer](#customer-object)), `nextCursor`, `piiIncluded`

### Add a customer

```http
POST /customers
```

Like Add customer in the dashboard. Nothing is sent to them. Refused with 409 when that email is a customer already. Names and contact details come back only with read\_customer\_pii.

* Permission: `write_customers`
* Body: [CustomerInput](#customerinput-object), with an `Idempotency-Key` header
* Answer: `201` with `data` ([Customer](#customer-object)), `piiIncluded`

### Get a customer

```http
GET /customers/{id}
```

* Permission: `read_customers`
* Answer: `200` with `data` ([Customer](#customer-object)), `piiIncluded`

## Checkouts

### List checkouts

```http
GET /checkouts
```

* Permission: `read_checkouts`
* Query: `cursor`, `limit`, `updated_since`
* Answer: `200` with `checkouts` (list of [Checkout](#checkout-object)), `nextCursor`, `piiIncluded`

### Get a checkout

```http
GET /checkouts/{id}
```

* Permission: `read_checkouts`
* Answer: `200` with `data` ([Checkout](#checkout-object)), `piiIncluded`

## Webhooks

### List webhooks

```http
GET /webhooks
```

The ones this token made. All of them on one page.

* Permission: `write_webhooks`
* Answer: `200` with `webhooks` (list of [Webhook](#webhook-object)), `nextCursor`

### Create a webhook

```http
POST /webhooks
```

The answer has the secret, this once. The webhook belongs to this token: it hears about what the token can read, not about what the token itself changed, and it stops when the token does. A store can have 20.

* Permission: `write_webhooks`
* Body: [WebhookInput](#webhookinput-object), with an `Idempotency-Key` header
* Answer: `201` with `data` ([Webhook](#webhook-object))

### Get a webhook

```http
GET /webhooks/{id}
```

* Permission: `write_webhooks`
* Answer: `200` with `data` ([Webhook](#webhook-object))

### Change a webhook

```http
PATCH /webhooks/{id}
```

* Permission: `write_webhooks`
* Body: [WebhookUpdate](#webhookupdate-object), with an `Idempotency-Key` header
* Answer: `200` with `data` ([Webhook](#webhook-object))

### Delete a webhook

```http
DELETE /webhooks/{id}
```

* Permission: `write_webhooks`
* Needs an `Idempotency-Key` header
* Answer: `200` with `ok`

## Objects

### Store object

| Field | Type | |
| --- | --- | --- |
| `id` | string | |
| `name` | string | |
| `username` | string | |
| `currency` | string | Three-letter code, like INR |
| `primaryDomain` | string or null | |
| `storefrontUrl` | string or null | |

### Product object

| Field | Type | |
| --- | --- | --- |
| `id` | string | |
| `name` | string | |
| `slug` | string | The product's web address on the store |
| `description` | string | HTML |
| `price` | number | What the shopper pays. In the store's currency, main unit: 499 means ₹499. |
| `discountedPrice` | number | The higher price shown crossed out next to it (compare-at price). 0 for none. In the store's currency, main unit: 499 means ₹499. |
| `isActive` | boolean | On sale. false = draft |
| `sku` | string | |
| `barcode` | string | |
| `vendorName` | string | Brand |
| `productType` | string | |
| `weight` | number | In kilograms |
| `tags` | list of strings | |
| `category` | string | |
| `categoryName` | string | |
| `imageUrl` | string | The main image |
| `media` | list of objects | |
| `media[].url` | string | |
| `media[].type` | `image`, `video` | |
| `media[].alt` | string | Describes the image for screen readers and search |
| `media[].width` | number | |
| `media[].height` | number | |
| `options` | list of objects | Up to 3, like Size and Colour |
| `options[].name` | string | Like Size |
| `options[].values` | list of strings | |
| `packConfig` | object | Packs of the same product that share the single's stock. |
| `packConfig.enabled` | boolean | |
| `packConfig.optionName` | string | The option packs are added as. Default: Pack |
| `packConfig.singleLabel` | string | What one unit is called. Default: Single |
| `packConfig.roundToNine` | boolean | Percentage prices end in 9 |
| `packConfig.sizes` | list of objects | |
| `packConfig.sizes[].quantity` | integer | 2 to 100 |
| `packConfig.sizes[].label` | string | Default: Pack of \<quantity> |
| `packConfig.sizes[].pricing` | `fixed`, `percent` | |
| `packConfig.sizes[].price` | number | The whole pack's price, for fixed pricing. In the store's currency, main unit: 499 means ₹499. |
| `packConfig.sizes[].percentOff` | number | Off the price of that many singles, for percent pricing |
| `trackInventory` | boolean | false = never runs out |
| `stock` | integer | For a product without variants. With variants, each variant has its own |
| `currencyCode` | string | Leave out to use the store's currency |
| `isArchieved` | boolean | Archived: hidden from the store and from the products list |
| `variants` | list of [Variant](#variant-object) | |
| `createdAt` | date | |
| `updatedAt` | date | |
| `catalogItemId` | string | The id used in Meta and Google product feeds |

### Variant object

| Field | Type | |
| --- | --- | --- |
| `id` | string | The option values joined, like "Red / L". Use it as variantId |
| `optionValues` | list of strings | One value for each option, in the options' order |
| `price` | number | What the shopper pays. In the store's currency, main unit: 499 means ₹499. |
| `discountedPrice` | number | Compare-at price, shown crossed out. 0 for none. In the store's currency, main unit: 499 means ₹499. |
| `stock` | integer | |
| `sku` | string | |
| `imageUrl` | string | |
| `unitsPerPack` | integer | Over 1 for a pack, which sells that many units of another variant |
| `stockVariantId` | string | For a pack: the variant whose stock it sells |
| `catalogItemId` | string | The id used in Meta and Google product feeds |

### ProductInput object

| Field | Type | |
| --- | --- | --- |
| `name` | string | |
| `slug` | string | The product's web address on the store |
| `description` | string | HTML |
| `price` | number | What the shopper pays. In the store's currency, main unit: 499 means ₹499. |
| `discountedPrice` | number | The higher price shown crossed out next to it (compare-at price). 0 for none. In the store's currency, main unit: 499 means ₹499. |
| `isActive` | boolean | On sale. false = draft |
| `sku` | string | |
| `barcode` | string | |
| `vendorName` | string | Brand |
| `productType` | string | |
| `weight` | number | In kilograms |
| `tags` | list of strings | |
| `category` | string | |
| `categoryName` | string | |
| `imageUrl` | string | The main image |
| `media` | list of objects | |
| `media[].url` | string | |
| `media[].type` | `image`, `video` | |
| `media[].alt` | string | Describes the image for screen readers and search |
| `media[].width` | number | |
| `media[].height` | number | |
| `options` | list of objects | Up to 3, like Size and Colour |
| `options[].name` | string | Like Size |
| `options[].values` | list of strings | |
| `packConfig` | object | Packs of the same product that share the single's stock. |
| `packConfig.enabled` | boolean | |
| `packConfig.optionName` | string | The option packs are added as. Default: Pack |
| `packConfig.singleLabel` | string | What one unit is called. Default: Single |
| `packConfig.roundToNine` | boolean | Percentage prices end in 9 |
| `packConfig.sizes` | list of objects | |
| `packConfig.sizes[].quantity` | integer | 2 to 100 |
| `packConfig.sizes[].label` | string | Default: Pack of \<quantity> |
| `packConfig.sizes[].pricing` | `fixed`, `percent` | |
| `packConfig.sizes[].price` | number | The whole pack's price, for fixed pricing. In the store's currency, main unit: 499 means ₹499. |
| `packConfig.sizes[].percentOff` | number | Off the price of that many singles, for percent pricing |
| `trackInventory` | boolean | false = never runs out |
| `stock` | integer | For a product without variants. With variants, each variant has its own |
| `currencyCode` | string | Leave out to use the store's currency |
| `variants` | list of [VariantInput](#variantinput-object) | Replaces the whole list, so send every variant |
| `collectionIds` | list of strings | Puts the product in these manual collections, and takes it out of others. Needs the write\_collections permission |
| `costPrice` | number | What it costs you. Shoppers never see it. In the store's currency, main unit: 499 means ₹499. |
| `seoTitle` | string | |
| `seoDescription` | string | |
| `hsCode` | string | |
| `countryOfOrigin` | string | Two-letter country code |
| `taxable` | boolean | |
| `taxRate` | number | GST %, like 18 |

### VariantInput object

| Field | Type | |
| --- | --- | --- |
| `id` | string | Leave out: it is made from optionValues |
| `optionValues` | list of strings | One value for each option, in the options' order |
| `price` | number | What the shopper pays. In the store's currency, main unit: 499 means ₹499. |
| `discountedPrice` | number | Compare-at price, shown crossed out. 0 for none. In the store's currency, main unit: 499 means ₹499. |
| `stock` | integer | |
| `sku` | string | |
| `imageUrl` | string | |
| `weight` | number | In kilograms. Default: the product's |

### InventoryInput object

| Field | Type | |
| --- | --- | --- |
| `stock` | integer | The new stock |
| `variantId` | string | Needed for a product with variants |

### InventoryLevel object

| Field | Type | |
| --- | --- | - |
| `productId` | string | |
| `variantId` | string or null | |
| `stock` | integer | |

### InventoryUpdate object

| Field | Type | |
| --- | --- | --- |
| `items` | list of [InventoryChange](#inventorychange-object) | 1 to 100 |

### InventoryChange object

| Field | Type | |
| --- | --- | --- |
| `sku` | string | The product's or variant's SKU. Refused when more than one has it. Or send productId |
| `productId` | string | |
| `variantId` | string | With productId, for a product with variants |
| `stock` | integer | Set the stock to this |
| `change` | integer | Or add this much. A minus takes away, and is refused when there isn't enough |

### InventoryResult object

| Field | Type | |
| --- | --- | --- |
| `index` | integer | The item's place in your list, from 0 |
| `ok` | boolean | false = nothing changed for this item. code and error say why |
| `productId` | string or null | |
| `variantId` | string or null | |
| `sku` | string or null | As you sent it |
| `stock` | integer or null | The stock now |
| `code` | string | invalid\_item, not\_found, sku\_not\_unique, variant\_needed, pack, not\_tracked, not\_enough\_stock or listed\_twice |
| `error` | string | The same in words |

### Collection object

| Field | Type | |
| --- | --- | --- |
| `id` | string | |
| `title` | string | |
| `slug` | string | The collection's web address on the store |
| `description` | string | |
| `imageUrl` | string | |
| `isActive` | boolean | |
| `type` | `manual`, `automated` | manual = the products in productIds. automated = the products that match rules |
| `productIds` | list of strings | The products in it, in order |
| `rules` | list of [CollectionRule](#collectionrule-object) | For automated collections |
| `disjunctive` | boolean | true = a product needs to match any rule. false = all of them |
| `seoTitle` | string | |
| `metaDescription` | string | |
| `productCount` | integer | |
| `metafieldValues` | object | The store's own collection fields, under custom |
| `createdAt` | date | |
| `updatedAt` | date | |

### CollectionInput object

| Field | Type | |
| --- | --- | --- |
| `title` | string | |
| `slug` | string | The collection's web address on the store |
| `description` | string | |
| `imageUrl` | string | |
| `isActive` | boolean | |
| `type` | `manual`, `automated` | manual = the products in productIds. automated = the products that match rules |
| `productIds` | list of strings | The products in it, in order |
| `rules` | list of [CollectionRule](#collectionrule-object) | For automated collections |
| `disjunctive` | boolean | true = a product needs to match any rule. false = all of them |
| `seoTitle` | string | |
| `metaDescription` | string | |

### CollectionRule object

| Field | Type | |
| --- | --- | --- |
| `field` | `title`, `vendor`, `category`, `price`, `inventory` | |
| `relation` | `equals`, `not_equals`, `contains`, `starts_with`, `ends_with`, `greater_than`, `less_than` | Text: equals to ends\_with. Numbers: equals, greater\_than, less\_than |
| `value` | string | |

### Order object

| Field | Type | |
| --- | --- | --- |
| `id` | string | |
| `orderNumber` | string | |
| `currency` | string | Three-letter code, like INR |
| `totalAmount` | integer | In the order's currency, smallest unit: 49900 means ₹499. |
| `subtotalAmount` | integer | In the order's currency, smallest unit: 49900 means ₹499. |
| `shippingAmount` | integer | In the order's currency, smallest unit: 49900 means ₹499. |
| `discountAmount` | integer | In the order's currency, smallest unit: 49900 means ₹499. |
| `taxAmount` | integer | In the order's currency, smallest unit: 49900 means ₹499. |
| `status` | `pending`, `confirmed`, `processing`, `shipped`, `delivered`, `cancelled`, `refunded`, `returned` | pending = not paid or confirmed yet: don't count it as a sale |
| `fulfillmentStatus` | `unfulfilled`, `partial`, `in_progress`, `on_hold`, `fulfilled` | |
| `payment` | object | |
| `payment.method` | `prepaid`, `cod` | |
| `payment.status` | `pending`, `authorized`, `captured`, `failed`, `refunded`, `partially_refunded` | captured = paid |
| `payment.paidAt` | date or null | |
| `payment.amountRefunded` | integer | In the order's currency, smallest unit: 49900 means ₹499. |
| `items` | list of [OrderItem](#orderitem-object) | |
| `fulfillments` | list of [Fulfillment](#fulfillment-object) | Shipments |
| `tags` | list of strings | |
| `attribution` | object | Where the shopper came from: utm\_source, utm\_medium, utm\_campaign, ad click ids, referrer and landingPage |
| `channelOrigin` | object | Set when the order came from another sales channel |
| `channelOrigin.channel` | string | Like amazon |
| `channelOrigin.externalOrderId` | string | |
| `cancelledAt` | date or null | |
| `createdAt` | date | |
| `updatedAt` | date | |
| `customer` | object | Only with the read\_customer\_pii permission. |
| `customer.customerId` | string or null | |
| `customer.name` | string | |
| `customer.email` | string | |
| `customer.phone` | string | |
| `shippingAddress` | object | Only with the read\_customer\_pii permission. |
| `shippingAddress.name` | string | |
| `shippingAddress.phone` | string | |
| `shippingAddress.email` | string | |
| `shippingAddress.line1` | string | |
| `shippingAddress.line2` | string | |
| `shippingAddress.landmark` | string | |
| `shippingAddress.city` | string | |
| `shippingAddress.state` | string | |
| `shippingAddress.postalCode` | string | |
| `shippingAddress.country` | string | Two-letter country code, like IN |
| `billingAddress` | object | Only with the read\_customer\_pii permission. |
| `billingAddress.name` | string | |
| `billingAddress.phone` | string | |
| `billingAddress.email` | string | |
| `billingAddress.line1` | string | |
| `billingAddress.line2` | string | |
| `billingAddress.landmark` | string | |
| `billingAddress.city` | string | |
| `billingAddress.state` | string | |
| `billingAddress.postalCode` | string | |
| `billingAddress.country` | string | Two-letter country code, like IN |
| `note` | string | The merchant's note. Only with the read\_customer\_pii permission. |
| `cartToken` | string | Only with the read\_customer\_pii permission. |

### OrderItem object

| Field | Type | |
| --- | --- | --- |
| `productId` | string | |
| `variantId` | string | Empty for a product without variants |
| `variantLabel` | string | |
| `name` | string | The product's name when it was ordered |
| `sku` | string | |
| `imageUrl` | string | |
| `quantity` | integer | |
| `unitsPerPack` | integer | How many units one of these is. 1 unless it's a pack |
| `unitAmount` | integer | One item's price when it was ordered. In the order's currency, smallest unit: 49900 means ₹499. |
| `subtotalAmount` | integer | unitAmount × quantity. In the order's currency, smallest unit: 49900 means ₹499. |
| `originalUnitAmount` | integer or null | The price before a bundle offer, or null. In the order's currency, smallest unit: 49900 means ₹499. |
| `isDigital` | boolean | |

### Fulfillment object

| Field | Type | |
| --- | --- | --- |
| `id` | string | The shipment's id |
| `status` | `shipped`, `delivered`, `cancelled` | |
| `lineItems` | list of objects | |
| `lineItems[].productId` | string | |
| `lineItems[].variantId` | string | |
| `lineItems[].quantity` | integer | |
| `trackingNumber` | string | |
| `trackingCarrier` | string | |
| `trackingUrl` | string | |
| `waybill` | string | The courier's own number, when booked through a courier app |
| `carrierStatusHistory` | list of objects | Oldest first |
| `carrierStatusHistory[].status` | string | |
| `carrierStatusHistory[].rawStatus` | string | The courier's own words |
| `carrierStatusHistory[].at` | date | |
| `codAmount` | integer or null | Cash the courier collects for this parcel, or null. In the order's currency, smallest unit: 49900 means ₹499. |
| `notifyCustomer` | boolean | false when it was shipped without the shipping email |
| `shippedAt` | date | |
| `deliveredAt` | date or null | |
| `expectedDeliveryAt` | date or null | |

### FulfillmentInput object

\{} ships everything that is left, without tracking.

| Field | Type | |
| --- | --- | --- |
| `lineItems` | list of objects | What is in the parcel, up to 100. Leave it out to ship everything that is left |
| `lineItems[].productId` | string | |
| `lineItems[].variantId` | string | For a product with variants |
| `lineItems[].quantity` | integer | |
| `trackingNumber` | string | |
| `trackingCarrier` | string | The courier's name, like Delhivery |
| `trackingUrl` | string | Where the customer can follow it. Starts with http\:// or https\:// |
| `notifyCustomer` | boolean | Send the customer the store's shipping email. Default: true |

### FulfillmentUpdate object

Send only what changes. An empty text clears it.

| Field | Type | |
| --- | --- | --- |
| `trackingNumber` | string | |
| `trackingCarrier` | string | The courier's name, like Delhivery |
| `trackingUrl` | string | Where the customer can follow it. Starts with http\:// or https\:// |
| `notifyCustomer` | boolean | true sends the shipping email now, if this shipment was made without it. It never goes out twice |

### RemainingItem object

| Field | Type | |
| --- | --- | --- |
| `productId` | string | |
| `variantId` | string | Empty for a product without variants |
| `name` | string | |
| `quantity` | integer | Not shipped yet |

### OrderUpdate object

Anything else is refused. Prefer append\_note and add\_tags: they never wipe what someone else wrote.

| Field | Type | |
| --- | --- | --- |
| `note` | string | Replaces the whole note. Empty clears it. Can't be sent with append\_note |
| `append_note` | string | Adds a line under the note |
| `add_tags` | list of strings | |
| `remove_tags` | list of strings | |

### OrderAnnotation object

| Field | Type | |
| --- | --- | --- |
| `id` | string | |
| `note` | string | Only with the read\_customer\_pii permission. |
| `tags` | list of strings | |

### Return object

| Field | Type | |
| --- | --- | --- |
| `id` | string | |
| `orderId` | string | |
| `kind` | `return`, `exchange` | |
| `status` | `pending`, `received`, `completed`, `rejected`, `cancelled` | |
| `reasonCode` | `defective`, `wrong_item`, `not_as_described`, `no_longer_needed`, `other` | |
| `note` | string | Only with the read\_customer\_pii permission. |
| `lineItems` | list of objects | |
| `lineItems[].productId` | string | |
| `lineItems[].variantId` | string | |
| `lineItems[].name` | string | |
| `lineItems[].quantity` | integer | |
| `lineItems[].unitAmount` | integer | In the order's currency, smallest unit: 49900 means ₹499. |
| `refundAmount` | integer | In the order's currency, smallest unit: 49900 means ₹499. |
| `exchangeOrderId` | string or null | |
| `timeline` | list of objects | |
| `timeline[].type` | string | |
| `timeline[].message` | string | Only with the read\_customer\_pii permission. |
| `timeline[].at` | date | |
| `createdAt` | date | |
| `updatedAt` | date | |

### Customer object

| Field | Type | |
| --- | --- | --- |
| `id` | string | |
| `totalOrders` | integer | |
| `totalSpentAmount` | integer | In the order's currency, smallest unit: 49900 means ₹499. |
| `lastOrderAt` | date or null | |
| `tags` | list of strings | |
| `hasAccount` | boolean | |
| `acceptsEmailMarketing` | boolean | |
| `acceptsSmsMarketing` | boolean | |
| `unsubscribedFromRecoveryEmails` | boolean | |
| `emailVerifiedAt` | date or null | |
| `marketingConsentConfirmedAt` | date or null | |
| `source` | `checkout`, `import`, `manual`, `newsletter` | Where the customer was first added |
| `createdAt` | date | |
| `updatedAt` | date | |
| `email` | string | Only with the read\_customer\_pii permission. |
| `phone` | string | Only with the read\_customer\_pii permission. |
| `firstName` | string | Only with the read\_customer\_pii permission. |
| `lastName` | string | Only with the read\_customer\_pii permission. |

### CustomerInput object

| Field | Type | |
| --- | --- | --- |
| `email` | string | How Prebit recognises a customer. One customer for each |
| `firstName` | string | |
| `lastName` | string | |
| `phone` | string | A 10 digit number is taken as Indian |
| `address` | object | A full address, or leave it out |
| `address.name` | string | |
| `address.company` | string | |
| `address.line1` | string | |
| `address.line2` | string | |
| `address.city` | string | |
| `address.state` | string | |
| `address.postalCode` | string | |
| `address.country` | string | Two-letter code. Default IN |
| `address.phone` | string | |
| `acceptsEmailMarketing` | boolean | Only true when they asked for it |
| `acceptsSmsMarketing` | boolean | |
| `acceptsWhatsappMarketing` | boolean | |
| `note` | string | |
| `tags` | list of strings | |

### Checkout object

A cart, from the first item added. One left unfinished is an abandoned checkout.

| Field | Type | |
| --- | --- | --- |
| `id` | string | |
| `status` | `active`, `converted`, `abandoned` | |
| `currency` | string | |
| `totalAmount` | integer | In the order's currency, smallest unit: 49900 means ₹499. |
| `itemCount` | integer | |
| `items` | list of objects | |
| `items[].productId` | string | |
| `items[].variantId` | string | |
| `items[].name` | string | |
| `items[].quantity` | integer | |
| `items[].unitAmount` | integer | In the order's currency, smallest unit: 49900 means ₹499. |
| `items[].imageUrl` | string | |
| `customerId` | string | Only with the read\_customer\_pii permission. |
| `contact` | object | Only with the read\_customer\_pii permission. |
| `contact.name` | string | |
| `contact.email` | string | |
| `contact.phone` | string | |
| `attribution` | object | Only with the read\_customer\_pii permission. |
| `recoveryUrl` | string | Opens the shopper's cart again. Only with the read\_customer\_pii permission. |
| `createdAt` | date | |
| `updatedAt` | date | |

### Webhook object

| Field | Type | |
| --- | --- | --- |
| `id` | string | |
| `url` | string | A public https address on your server. Redirects aren't followed |
| `topics` | list of strings | What it hears about. The token needs permission to read it: read\_orders for orders, refunds, returns and courier updates, read\_products for products and stock, read\_collections, read\_customers, and for checkouts both read\_checkouts and read\_customer\_pii |
| `status` | `active`, `paused`, `off` | off = Prebit stopped it, see offReason |
| `offReason` | `failing`, `access` | failing = the address accepted nothing for 3 days. access = the person who made it lost their access |
| `failingSince` | date or null | Set while the address isn't accepting anything |
| `secret` | string | Checks the signature of what arrives. Only in the answer to creating the webhook, so save it then |
| `createdAt` | date | |
| `updatedAt` | date | |

### WebhookInput object

| Field | Type | |
| --- | --- | --- |
| `url` | string | A public https address on your server. Redirects aren't followed |
| `topics` | list of strings | What it hears about. The token needs permission to read it: read\_orders for orders, refunds, returns and courier updates, read\_products for products and stock, read\_collections, read\_customers, and for checkouts both read\_checkouts and read\_customer\_pii |

### WebhookUpdate object

Send only what changes.

| Field | Type | |
| --- | --- | --- |
| `url` | string | A public https address on your server. Redirects aren't followed |
| `topics` | list of strings | Replaces the whole list |
| `status` | `active`, `paused` | Pause it, or turn it on again. What happened in between isn't sent afterwards |

### WebhookEvent object

What arrives at a webhook's address. Its signature is in the X-Prebit-Signature header.

| Field | Type | |
| --- | --- | --- |
| `deliveryId` | string | The same when it is sent again |
| `eventId` | string | The same when it is sent again, and for every webhook that gets it. Remember it to skip repeats |
| `eventName` | `commerce.order.created.v1`, `commerce.order.paid.v1`, `commerce.order.confirmed.v1`, `commerce.order.updated.v1`, `commerce.order.fulfilled.v1`, `commerce.order.cancelled.v1`, `commerce.refund.created.v1`, `commerce.fulfillment.updated.v1`, `commerce.return.created.v1`, `commerce.return.updated.v1`, `catalog.product.updated.v1`, `inventory.updated.v1`, `catalog.collection.updated.v1`, `commerce.customer.updated.v1`, `commerce.customer.subscribed.v1`, `commerce.checkout.started.v1`, `commerce.checkout.updated.v1` | |
| `schemaVersion` | integer | |
| `occurredAt` | date | |
| `storeId` | string | |
| `aggregate` | object | What it is about. Names and contact details are never in an event |
| `aggregate.type` | `order`, `return`, `product`, `inventory`, `collection`, `customer`, `cart` | |
| `aggregate.id` | string | What to ask the API for: the order, return, product (also for inventory), collection, customer or checkout with this id |
| `source` | `storefront`, `admin`, `payment_webhook`, `sales_channel`, `system` | Where the change came from |
| `test` | boolean | true for Send test event: nothing happened, and the id isn't a real one |

### Error object

| Field | Type | |
| --- | --- | --- |
| `error` | string | What went wrong, in words |
| `code` | string | For your code to act on: missing\_token, invalid\_token, token\_expired, store\_closed, missing\_permission, apps\_only, invalid\_request, not\_found, idempotency\_key\_missing, idempotency\_key\_reused, request\_in\_progress, rate\_limited, internal\_error. When shipping also: order\_closed, order\_not\_ready, nothing\_to\_ship, quantity\_too\_high, courier\_booking, courier\_refused, courier\_tracking, fulfillment\_cancelled, fulfillment\_delivered. For customers also: customer\_exists. For webhooks also: invalid\_address, address\_taken, too\_many\_webhooks |
| `requestId` | string | Quote it when you ask us for help. Also in the X-Request-Id header |
