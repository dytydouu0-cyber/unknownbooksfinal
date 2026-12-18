import type { VercelRequest, VercelResponse } from '@vercel/node';
import { randomUUID } from 'node:crypto';
import { db } from '../../server/db';
import { requireAdmin } from '../../server/auth';
import { methodNotAllowed, requireJsonBody } from '../../server/http';

const currencyExponent = (currency: string) => ['JPY','KRW'].includes(currency) ? 0 : 2;
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  const admin = requireAdmin(req, res);
  if (!admin) return;
  const body = requireJsonBody(req);
  if (!body) return res.status(400).json({ error: 'Invalid request.' });
  const countryCode = typeof body.countryCode === 'string' ? body.countryCode.toUpperCase() : '';
  const displayCurrency = typeof body.displayCurrency === 'string' ? body.displayCurrency.toUpperCase() : '';
  const displayAmountMinor = Number(body.displayAmountMinor);
  const paymentCurrency = typeof body.paymentCurrency === 'string' ? body.paymentCurrency.toUpperCase() : '';
  const paymentAmountMinor = Number(body.paymentAmountMinor);
  const shippingMinor = Number(body.shippingMinor);
  const enabled = body.enabled === true;
  if (!/^[A-Z]{2}$/.test(countryCode) || !/^[A-Z]{3}$/.test(displayCurrency) || !/^[A-Z]{3}$/.test(paymentCurrency) || !Number.isSafeInteger(displayAmountMinor) || displayAmountMinor <= 0 || !Number.isSafeInteger(paymentAmountMinor) || paymentAmountMinor <= 0 || !Number.isSafeInteger(shippingMinor) || shippingMinor < 0) {
    return res.status(400).json({ error: 'Provide valid currency codes and integer amounts in the currency smallest unit.' });
  }
  if (currencyExponent(displayCurrency) === 0 && displayAmountMinor % 1 !== 0) return res.status(400).json({ error: 'Invalid zero-decimal display amount.' });
  try {
    await db()`UPDATE country_pricing SET display_currency = ${displayCurrency}, display_amount_minor = ${displayAmountMinor}, payment_currency = ${paymentCurrency}, payment_amount_minor = ${paymentAmountMinor}, shipping_minor = ${shippingMinor}, enabled = ${enabled}, updated_at = NOW() WHERE country_code = ${countryCode}`;
    await db()`INSERT INTO admin_activity_logs (id, admin_email, action, entity_type, entity_id, created_at) VALUES (${randomUUID()}, ${admin.email}, 'country_pricing_updated', 'country', ${countryCode}, NOW())`;
    return res.status(200).json({ updated: true });
  } catch (error) {
    console.error('Country pricing update error:', error);
    return res.status(503).json({ error: 'Pricing could not be updated.' });
  }
}
