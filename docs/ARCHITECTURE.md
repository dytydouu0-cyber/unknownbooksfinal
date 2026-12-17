# Architecture notes

## Trust boundaries

The browser stores only cart line IDs/quantities and the selected destination. It does not set the order total. The backend loads product/country configuration from PostgreSQL, calculates the payable amount and creates the Razorpay order.

Razorpay secrets, the admin password hash, session signing secret and webhook secret are server-side environment variables only. Admin API routes require a signed HttpOnly cookie. Public order tracking requires both the order reference and the checkout email.

## Checkout state model

1. `created` — order draft persisted, awaiting Razorpay payment.
2. `captured` — verified by checkout signature + payment fetch, or a verified `payment.captured` webhook.
3. `failed` / `setup_failed` — payment attempt failed or the provider order could not be prepared.

A payment record has a unique Razorpay payment ID. Razorpay webhook event IDs are unique. The order amount and currency must match the provider payment before the order is marked captured.

## Fulfilment state model

`awaiting_payment` → `paid` → `ready_for_fulfilment` → `submitted_to_pothi` → `shipped` → `delivered`.

An administrator can also cancel an order. The admin API prevents unpaid orders from entering the normal fulfilment sequence. Pothi order references and carrier tracking details are recorded as manual operational data.

## Country pricing

`country_pricing` separates:

- `display_currency` + `display_amount_minor`: amount shown to the shopper.
- `payment_currency` + `payment_amount_minor`: amount sent to Razorpay.
- `shipping_minor`: destination shipping amount in payment currency.
- `enabled`: whether the country is available for checkout.

The frontend's public pricing endpoint returns display values only for the selected country. The checkout endpoint independently checks enabled pricing and shipping before creating an order.
