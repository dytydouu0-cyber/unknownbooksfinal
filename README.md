# UNKNOWNBOOKS — Premium publishing storefront

A React + TypeScript storefront for UNKNOWNBOOKS, art-directed around deep black, charcoal and burnt orange. The 3D paperback viewer uses the supplied Beyond Money front and back cover files without changing their artwork.

## Product source of truth

The application uses the details in the supplied project brief:

- **Title:** Beyond Money: A Different View of Wealth
- **Author:** Unknown
- **Format:** Paperback
- **Page count:** 150
- **India list price:** ₹549
- **Product ID:** `beyond-money`

These values are centralised in `src/data/book.ts` and seeded in `db/migrations/001_initial.sql`.

## Stack

- React 19, TypeScript and Vite
- Three.js, React Three Fiber and Drei for the book viewer
- GSAP + ScrollTrigger for scroll reveals
- Lenis for smooth scrolling
- Custom interaction components styled to the brand; ReactBits is a component/snippet reference collection rather than a required runtime dependency
- Vercel Node serverless functions for backend endpoints
- PostgreSQL through `postgres`
- Razorpay Orders API and Checkout signature/webhook verification

## Local development

Use Node.js 20 or newer.

```bash
npm install
cp .env.example .env
npm run dev
```

The frontend can be explored without backend credentials. Checkout, newsletter/contact persistence, order tracking and the admin dashboard require the database and server environment variables below.

## Database setup

Provision a PostgreSQL database and set `DATABASE_URL`. Apply the initial migration:

```bash
npm run db:migrate
```

The migration creates products, the country allowlist and pricing configuration, users/profile/address tables, orders, order items, payments, fulfilment records, newsletter/contact submissions, admin activity logs, webhook idempotency records and API rate-limit buckets.

The seeded India product price is 54,900 paise (₹549). Shipping is intentionally unset. Configure a real shipping charge in the admin dashboard before accepting orders; the checkout API rejects a destination without a configured shipping amount.

## Admin setup

Generate a password hash locally:

```bash
npm run admin:hash -- "use-a-long-unique-password-here"
```

Put the printed `scrypt$...` value into `ADMIN_PASSWORD_HASH`, set `ADMIN_EMAIL`, and set `SESSION_SECRET` to a cryptographically random value of at least 32 characters. For example, generate a secret using a secure password manager or your operating system's cryptographic random generator.

Admin functions are server protected with an HMAC-signed, HttpOnly, SameSite cookie. Do not put `ADMIN_PASSWORD_HASH` or `SESSION_SECRET` in frontend variables. The admin workspace is available at `/admin`.

The dashboard includes:

- INR revenue, order counts and pending/paid summaries
- Recent orders and payment state
- Manual Pothi fulfilment status updates
- Pothi order reference and tracking information fields
- Per-country display price, payment currency, payment amount and shipping configuration

## Razorpay configuration

Set these as **server-side Vercel environment variables**:

```dotenv
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
```

Configure the Razorpay webhook URL as:

`https://unknownbooks.in/api/webhooks/razorpay`

Enable the payment events needed by the workflow, including `payment.captured` and `payment.failed`; enable refund events if you want refund status updates. The webhook handler verifies the signature against the original raw request body. The checkout verification handler validates the checkout signature and fetches the payment from Razorpay before an order can become paid.

The frontend never receives the secret key. The backend creates the Razorpay order from database-controlled product and country pricing; it does not trust a total sent by the browser. An idempotency key is stored for each checkout attempt and Razorpay payment IDs are unique in the database.

**International payments:** a country’s display currency is not automatically the charge currency. Country pricing stores both independently. Configure only currencies and methods enabled for the actual merchant account. Razorpay may require international-payment activation and account-specific approval; confirm the supported presentment currency, settlement currency, fees and conditions in the merchant dashboard before enabling a destination. The app does not silently convert or charge a different currency.

## Pothi fulfilment

There is no undocumented Pothi API endpoint in this project. The current workflow is intentionally manual:

1. A verified paid order enters the admin fulfilment queue.
2. An administrator marks it ready and records the Pothi order reference.
3. The administrator records any available tracking number / HTTPS tracking URL.
4. Fulfilment status is updated as the physical order progresses.

The code includes a 36-destination international allowlist based on Pothi's published “International Shipping to 36 countries by DHL” page. The names are normalised for display (for example, “Bengium” to “Belgium” and “Hongkong” to “Hong Kong”). This is a configuration starting point, not a guarantee that a particular DHL or postal service is currently available for every book/order. Confirm the live service, price, production lead time and tracking availability with Pothi before enabling each country.

Reference pages:

- https://pothi.com/pothi/news/international-shipping-36-countries-dhl
- https://pothi.com/shipping-and-delivery-policy
- https://razorpay.com/international-payment-gateway-india/
- https://razorpay.com/security/checklist

## Email configuration

Optional order confirmation email delivery uses Resend. Set:

```dotenv
RESEND_API_KEY=
EMAIL_FROM=UNKNOWNBOOKS <orders@unknownbooks.in>
```

If these are missing, the order flow does not claim an email was sent. Configure and verify the sending domain before enabling customer emails.

## Vercel deployment

1. Push this folder to the GitHub repository.
2. Import the repository into Vercel as a Vite project.
3. Add the environment variables from `.env.example` in Vercel Project Settings.
4. Provision PostgreSQL and run `npm run db:migrate` once.
5. Deploy a Preview build and test with Razorpay Test Mode credentials.
6. Configure the webhook URL and test captured, failed and duplicate webhook deliveries.
7. Verify the custom domain `unknownbooks.in`, HTTPS, email sender domain and shipping configuration.
8. Switch to live payment credentials only after test orders, fulfilment and policy review are complete.

`vercel.json` contains the Vite build/output configuration and SPA routing. No Netlify configuration is included.

## Current implementation boundaries — review before launch

This is a substantial working storefront and integration scaffold, but it is **not yet a fully launched production commerce business**. These items still require implementation or external setup:

- Customer registration, login, saved-address management and authenticated order history are not finished. The account page currently explains that guest checkout is the available route.
- The customer-facing order tracking endpoint is available when the database is configured; fulfilment data must first be entered by an administrator. The current 3D viewer models a paperback with the supplied front/back cover textures, thickness, rotation and hinged cover motion; realistic individual page-turn simulation is not included yet.
- Product content and the homepage are currently source-controlled. A full CMS for editing all site copy, changing product images and managing every policy page is not implemented. The interior preview spread is an illustrative on-site teaser, not extracted manuscript pages; replace it with approved interior artwork before launch.
- Refund state is recorded from supported webhook events; a refund-initiation UI/API is not implemented.
- No automatic Pothi API integration is assumed. Fulfilment is manual until Pothi provides and confirms an official integration for the account.
- Shipping prices, country-by-country book prices and charge currencies are intentionally unconfigured except for the seeded India list price. Add verified values before taking money.
- Add and verify a transactional email domain. Add any required tax, legal, privacy, consumer protection and business disclosures for the markets where the store will operate.
- Add Vercel Firewall/WAF rules and production monitoring. The API includes database-backed rate limiting and a honeypot for contact/newsletter forms, but provider-side edge protection and operational monitoring should also be configured.

Payment-gateway ownership, KYC and merchant verification must be completed by an eligible legal account holder in accordance with Razorpay's requirements. Do not try to bypass provider age or identity checks.

## Folder map

```text
api/                    Vercel serverless endpoints
  admin/                Admin login, overview, orders, pricing, fulfilment
  checkout/             Razorpay order creation and verification
  webhooks/             Razorpay webhook receiver
  store/                Public country pricing endpoint
  contact.ts            Contact form persistence
  newsletter.ts         Newsletter persistence
  track-order.ts        Order reference + email lookup
db/migrations/          PostgreSQL schema and seed data
docs/                   Deployment and integration notes
public/images/          Original supplied front/back cover artwork
scripts/                Migration and admin-password utilities
server/                 Database, auth, Razorpay, email and rate-limit helpers
src/                    React app, pages, contexts, 3D scene and styles
```
