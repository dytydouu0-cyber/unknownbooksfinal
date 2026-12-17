import type { VercelRequest, VercelResponse } from '@vercel/node';
import { randomUUID } from 'node:crypto';
import { db } from '../../server/db';
import { requireAdmin } from '../../server/auth';
import { methodNotAllowed, requireJsonBody } from '../../server/http';

const statuses = new Set(['paid','ready_for_fulfilment','submitted_to_pothi','shipped','delivered','cancelled']);
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  const admin = requireAdmin(req, res);
  if (!admin) return;
  const body = requireJsonBody(req);
  const orderId = typeof body?.orderId === 'string' ? body.orderId : '';
  const status = typeof body?.status === 'string' ? body.status : '';
  const pothiOrderReference = typeof body?.pothiOrderReference === 'string' ? body.pothiOrderReference.trim().slice(0, 120) : '';
  const trackingNumber = typeof body?.trackingNumber === 'string' ? body.trackingNumber.trim().slice(0, 120) : '';
  const trackingUrl = typeof body?.trackingUrl === 'string' ? body.trackingUrl.trim().slice(0, 500) : '';
  if (trackingUrl && !/^https:\/\//i.test(trackingUrl)) return res.status(400).json({ error: 'Tracking URL must use HTTPS.' });
  if (!orderId || !statuses.has(status)) return res.status(400).json({ error: 'A valid order and fulfilment status are required.' });
  try {
    const sql = db();
    const [order] = await sql`SELECT id, payment_status FROM orders WHERE id = ${orderId} LIMIT 1`;
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (order.payment_status !== 'captured' && status !== 'cancelled') return res.status(409).json({ error: 'Only a payment-verified order can enter fulfilment.' });
    await sql.begin(async (tx) => {
      await tx`UPDATE orders SET fulfilment_status = ${status}, updated_at = NOW() WHERE id = ${orderId}`;
      await tx`INSERT INTO fulfilments (id, order_id, status, pothi_order_reference, tracking_number, tracking_url, updated_at) VALUES (${randomUUID()}, ${orderId}, ${status}, ${pothiOrderReference || null}, ${trackingNumber || null}, ${trackingUrl || null}, NOW()) ON CONFLICT (order_id) DO UPDATE SET status = EXCLUDED.status, pothi_order_reference = COALESCE(EXCLUDED.pothi_order_reference, fulfilments.pothi_order_reference), tracking_number = COALESCE(EXCLUDED.tracking_number, fulfilments.tracking_number), tracking_url = COALESCE(EXCLUDED.tracking_url, fulfilments.tracking_url), updated_at = NOW()`;
      await tx`INSERT INTO admin_activity_logs (id, admin_email, action, entity_type, entity_id, created_at) VALUES (${randomUUID()}, ${admin.email}, 'fulfilment_status_updated', 'order', ${orderId}, NOW())`;
    });
    return res.status(200).json({ updated: true });
  } catch (error) {
    console.error('Fulfilment update error:', error);
    return res.status(503).json({ error: 'Could not update fulfilment status.' });
  }
}
