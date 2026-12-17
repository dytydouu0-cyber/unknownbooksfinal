import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db } from '../../server/db';

const allowed = new Set(['IN','AU','AT','BE','CA','HR','CZ','FI','FR','DE','GR','HK','HU','ID','IE','IT','JP','KR','LV','NL','NZ','NO','PH','PL','PT','RO','RU','SG','ES','SE','CH','TW','TH','TR','UA','GB','US']);
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'Method not allowed.' }); }
  const code = typeof req.query.country === 'string' ? req.query.country.toUpperCase() : 'IN';
  if (!allowed.has(code)) return res.status(400).json({ error: 'Unsupported delivery country.' });
  try {
    const [pricing] = await db()`SELECT country_code, display_currency, display_amount_minor, enabled FROM country_pricing WHERE country_code = ${code} LIMIT 1`;
    if (!pricing) return res.status(404).json({ error: 'Country pricing is not configured.' });
    return res.status(200).json({ pricing: { countryCode: pricing.country_code, displayCurrency: pricing.display_currency, displayAmountMinor: pricing.display_amount_minor == null ? null : Number(pricing.display_amount_minor), enabled: Boolean(pricing.enabled) } });
  } catch (error) {
    console.error('Store pricing fetch error:', error);
    return res.status(503).json({ error: 'Country pricing is unavailable.' });
  }
}
