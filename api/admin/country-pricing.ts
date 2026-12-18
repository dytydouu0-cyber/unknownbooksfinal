import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db } from '../../server/db';
import { requireAdmin } from '../../server/auth';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'Method not allowed.' }); }
  if (!requireAdmin(req, res)) return;
  try {
    const countries = await db()`SELECT c.code, c.name, c.local_currency, c.currency_symbol, c.international, c.pothi_listed, cp.display_currency, cp.display_amount_minor, cp.payment_currency, cp.payment_amount_minor, cp.shipping_minor, cp.enabled FROM countries c LEFT JOIN country_pricing cp ON cp.country_code = c.code ORDER BY c.international, c.name`;
    return res.status(200).json({ countries });
  } catch (error) {
    console.error('Country pricing list error:', error);
    return res.status(503).json({ error: 'Country pricing data is unavailable.' });
  }
}
