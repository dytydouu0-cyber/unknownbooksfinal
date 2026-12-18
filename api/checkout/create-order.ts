import type { VercelRequest, VercelResponse } from '@vercel/node';
import { randomUUID } from 'node:crypto';
import { db } from '../../server/db';
import { createRazorpayOrder, publicRazorpayKey } from '../../server/razorpay';
import { isEmail, methodNotAllowed, requireJsonBody } from '../../server/http';
import { enforceRateLimit } from '../../server/rate-limit';

const allowedCountryCodes = new Set(['IN','AU','AT','BE','CA','HR','CZ','FI','FR','DE','GR','HK','HU','ID','IE','IT','JP','KR','LV','NL','NZ','NO','PH','PL','PT','RO','RU','SG','ES','SE','CH','TW','TH','TR','UA','GB','US']);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  if (!await enforceRateLimit(req, res, 'checkout-create', 8, 600)) return;
  const body = requireJsonBody(req);
  if (!body) return res.status(400).json({ error: 'A valid JSON request is required.' });
  const countryCode = typeof body.countryCode === 'string' ? body.countryCode.toUpperCase() : '';
  const idempotencyKey = typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim() : '';
  if (idempotencyKey.length < 12 || idempotencyKey.length > 100 || !/^[a-zA-Z0-9_-]+$/.test(idempotencyKey)) return res.status(400).json({ error: 'A valid checkout attempt key is required.' });
  const customer = body.customer as Record<string, unknown> | undefined;
  const items = body.items as Array<Record<string, unknown>> | undefined;
  if (!allowedCountryCodes.has(countryCode)) return res.status(400).json({ error: 'This destination is not in the configured delivery list.' });
  if (!customer || !Array.isArray(items) || items.length !== 1) return res.status(400).json({ error: 'A single valid product line and customer details are required.' });
  const name = typeof customer.fullName === 'string' ? customer.fullName.trim() : '';
  const email = customer.email;
  const phone = typeof customer.phone === 'string' ? customer.phone.trim() : '';
  const address = typeof customer.address === 'string' ? customer.address.trim() : '';
  const city = typeof customer.city === 'string' ? customer.city.trim() : '';
  const state = typeof customer.state === 'string' ? customer.state.trim() : '';
  const postalCode = typeof customer.postalCode === 'string' ? customer.postalCode.trim() : '';
  const item = items[0];
  const productId = item.productId;
  const quantity = Number(item.quantity);
  if (name.length < 2 || name.length > 120 || !isEmail(email) || phone.length < 7 || phone.length > 25 || address.length < 5 || city.length < 2 || state.length < 2 || postalCode.length < 3 || !Number.isInteger(quantity) || quantity < 1 || quantity > 10 || productId !== 'beyond-money') {
    return res.status(400).json({ error: 'Please review your contact, delivery and product details.' });
  }

  try {
    const sql = db();
    const [priorOrder] = await sql`SELECT id, order_reference, razorpay_order_id, amount_minor, currency, payment_status FROM orders WHERE idempotency_key = ${idempotencyKey} LIMIT 1`;
    if (priorOrder) {
      if (priorOrder.payment_status === 'captured') return res.status(409).json({ error: 'This checkout attempt is already paid. Please check your order confirmation.' });
      if (!priorOrder.razorpay_order_id) return res.status(409).json({ error: 'This checkout attempt is already being prepared. Please refresh and check the order before trying again.' });
      return res.status(200).json({ orderId: priorOrder.id, orderReference: priorOrder.order_reference, razorpayOrderId: priorOrder.razorpay_order_id, amount: Number(priorOrder.amount_minor), currency: String(priorOrder.currency), keyId: publicRazorpayKey() });
    }
    const [pricing] = await sql`
      SELECT cp.display_currency, cp.display_amount_minor, cp.payment_currency, cp.payment_amount_minor, cp.shipping_minor, cp.enabled,
             p.id AS product_id, p.name AS product_name
      FROM country_pricing cp
      JOIN products p ON p.id = ${productId} AND p.active = TRUE
      WHERE cp.country_code = ${countryCode}
      LIMIT 1
    `;
    if (!pricing || !pricing.enabled || pricing.display_amount_minor == null || pricing.payment_amount_minor == null) {
      return res.status(409).json({ error: 'Pricing for this destination has not been configured yet. No payment has been started.' });
    }
    if (pricing.shipping_minor == null) {
      return res.status(409).json({ error: 'Shipping for this destination has not been configured yet. No payment has been started.' });
    }
    const paymentCurrency = String(pricing.payment_currency).toUpperCase();
    const exponent = ['JPY', 'KRW'].includes(paymentCurrency) ? 0 : 2;
    const subtotal = Number(pricing.payment_amount_minor) * quantity;
    const amount = subtotal + Number(pricing.shipping_minor);
    if (!Number.isSafeInteger(amount) || amount <= 0) return res.status(409).json({ error: 'Configured checkout total is invalid.' });

    const id = randomUUID();
    const reference = `UB-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${id.slice(0, 6).toUpperCase()}`;
    const shippingAddress = { name, email, phone, country: String(customer.country || countryCode), countryCode, state, city, address, postalCode };
    await sql`
      INSERT INTO orders (id, order_reference, idempotency_key, customer_name, customer_email, customer_phone, country_code, currency, amount_minor, payment_status, fulfilment_status, shipping_address)
      VALUES (${id}, ${reference}, ${idempotencyKey}, ${name}, ${email}, ${phone}, ${countryCode}, ${paymentCurrency}, ${amount}, 'created', 'awaiting_payment', ${sql.json(shippingAddress)})
    `;
    await sql`
      INSERT INTO order_items (id, order_id, product_id, product_name, quantity, unit_amount_minor, currency)
      VALUES (${randomUUID()}, ${id}, ${productId}, ${String(pricing.product_name)}, ${quantity}, ${Number(pricing.payment_amount_minor)}, ${paymentCurrency})
    `;

    try {
      const razorpayOrder = await createRazorpayOrder({
        amount,
        currency: paymentCurrency,
        receipt: reference,
        notes: { internal_order_id: id, order_reference: reference, country_code: countryCode },
      });
      const razorpayOrderId = String(razorpayOrder.id || '');
      if (!razorpayOrderId) throw new Error('Razorpay did not return an order ID.');
      await sql`UPDATE orders SET razorpay_order_id = ${razorpayOrderId}, updated_at = NOW() WHERE id = ${id}`;
      return res.status(201).json({ orderId: id, orderReference: reference, razorpayOrderId, amount, currency: paymentCurrency, keyId: publicRazorpayKey(), paymentCurrencyExponent: exponent });
    } catch (error) {
      await sql`UPDATE orders SET payment_status = 'setup_failed', updated_at = NOW() WHERE id = ${id}`;
      throw error;
    }
  } catch (error) {
    console.error('Create order error:', error);
    const message = error instanceof Error ? error.message : 'Unable to create the order.';
    const status = message.includes('not configured') ? 503 : 500;
    return res.status(status).json({ error: status === 503 ? message : 'The secure checkout could not be prepared. No payment has been confirmed.' });
  }
}
