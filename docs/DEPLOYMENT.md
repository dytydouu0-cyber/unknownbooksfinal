# Production deployment checklist

## Before preview deployment

- [ ] Install dependencies and run `npm run typecheck` / `npm run build` locally.
- [ ] Provision PostgreSQL and apply `db/migrations/001_initial.sql`.
- [ ] Set a unique `SESSION_SECRET`, `ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH`.
- [ ] Configure the correct India shipping amount; do not assume it is free.
- [ ] Review product details against the final print proof: Beyond Money, Unknown, 150 pages, paperback, ₹549.
- [ ] Confirm the front and back cover files in `public/images/` are the approved artwork.
- [ ] Review privacy, returns/refunds, terms, shipping and contact disclosures.

## Payment test

- [ ] Set Razorpay Test Mode key ID and secret in Vercel Preview.
- [ ] Verify the order total is derived from database pricing, not client input.
- [ ] Test a successful captured payment and confirm the order changes to `captured` / `paid`.
- [ ] Test a failed payment; it must not enter fulfilment.
- [ ] Replay the same webhook event; it must be idempotent.
- [ ] Try a forged or mismatched signature; it must be rejected.
- [ ] Verify an unsupported currency or unconfigured shipping rate is rejected before checkout.
- [ ] Configure webhook delivery to `/api/webhooks/razorpay`.

## Fulfilment test

- [ ] Place a test order to a supported destination.
- [ ] Check that only verified paid orders enter the fulfilment queue.
- [ ] Record a Pothi order reference manually.
- [ ] Add a real tracking number/HTTPS URL only when the carrier has issued one.
- [ ] Update status through ready, submitted, shipped and delivered as appropriate.
- [ ] Confirm the public tracking lookup requires both order reference and checkout email.

## International launch

- [ ] Reconfirm the 36-country destination list and Pothi service level directly with Pothi.
- [ ] Set a country display price independently from the actual payment currency/amount.
- [ ] Confirm each payment currency and international payments are enabled for the Razorpay merchant account.
- [ ] Confirm payment fees, forex conversion, settlement currency and applicable compliance requirements.
- [ ] Configure actual shipping costs and delivery expectations for each destination.
- [ ] Disable any country without a verified price, shipping option or supported payment route.

## Operations

- [ ] Configure Resend and verify the sending domain before customer emails are enabled.
- [ ] Configure Vercel Firewall/WAF, error monitoring and database backups.
- [ ] Review admin access and rotate secrets if an administrator leaves.
- [ ] Monitor pending, failed and captured payments and reconcile them with Razorpay.
