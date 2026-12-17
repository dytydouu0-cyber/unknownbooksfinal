import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db } from '../server/db';
import { isEmail, methodNotAllowed, requireJsonBody } from '../server/http';
import { enforceRateLimit } from '../server/rate-limit';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  if (!await enforceRateLimit(req, res, 'order-track', 8, 900)) return;
  const body = requireJsonBody(req);
  const orderReference = typeof body?.orderReference === 'string' ? body.orderReference.trim().slice(0, 60) : '';
  const email = body?.email;
  if (!orderReference || !isEmail(email)) return res.status(400).json({ error: 'Enter the order reference and the email address used at checkout.' });
  try {
    const [order] = await db()`
      SELECT o.order_reference, o.payment_status, o.fulfilment_status, o.created_at, o.currency,
             f.pothi_order_reference, f.tracking_number, f.tracking_url
      FROM orders o LEFT JOIN fulfilments f ON f.order_id = o.id
      WHERE o.order_reference = ${orderReference} AND LOWER(o.customer_email) = LOWER(${email}) LIMIT 1
    `;
    if (!order) return res.status(404).json({ error: 'No matching order was found. Check both details and try again.' });
    return res.status(200).json({ order: {
      reference: order.order_reference, paymentStatus: order.payment_status, fulfilmentStatus: order.fulfilment_status,
      createdAt: order.created_at, pothiReference: order.pothi_order_reference || null,
      trackingNumber: order.tracking_number || null, trackingUrl: order.tracking_url || null,
    } });
  } catch (error) {
    console.error('Order tracking error:', error);
    return res.status(503).json({ error: 'Order tracking is temporarily unavailable.' });
  }
}
