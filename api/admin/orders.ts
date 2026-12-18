import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db } from '../../server/db';
import { requireAdmin } from '../../server/auth';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'Method not allowed.' }); }
  if (!requireAdmin(req, res)) return;
  try {
    const orders = await db()`SELECT o.id, o.order_reference, o.customer_name, o.customer_email AS email, o.customer_phone, o.country_code, o.currency, o.amount_minor, o.payment_status, o.fulfilment_status AS status, o.shipping_address, o.created_at, f.pothi_order_reference, f.tracking_number, f.tracking_url FROM orders o LEFT JOIN fulfilments f ON f.order_id = o.id ORDER BY o.created_at DESC LIMIT 100`;
    return res.status(200).json({ orders });
  } catch (error) {
    console.error('Admin orders error:', error);
    return res.status(503).json({ error: 'Order database is unavailable.' });
  }
}
