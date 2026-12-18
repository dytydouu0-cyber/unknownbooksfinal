import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db } from '../../server/db';
import { requireAdmin } from '../../server/auth';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'Method not allowed.' }); }
  if (!requireAdmin(req, res)) return;
  try {
    const sql = db();
    const [counts] = await sql`
      SELECT COUNT(*)::int AS total_orders,
        COUNT(*) FILTER (WHERE payment_status = 'captured')::int AS paid_orders,
        COUNT(*) FILTER (WHERE payment_status IN ('created','failed','setup_failed'))::int AS pending_orders,
        COALESCE(SUM(amount_minor) FILTER (WHERE payment_status = 'captured' AND currency = 'INR'), 0)::bigint AS revenue_inr
      FROM orders
    `;
    const [queue] = await sql`SELECT COUNT(*)::int AS total FROM orders WHERE payment_status = 'captured' AND fulfilment_status NOT IN ('shipped','delivered','cancelled')`;
    return res.status(200).json({ revenue: Number(counts.revenue_inr), totalOrders: counts.total_orders, paidOrders: counts.paid_orders, pendingOrders: counts.pending_orders, fulfilmentQueue: queue.total, revenueCurrency: 'INR' });
  } catch (error) {
    console.error('Admin overview error:', error);
    return res.status(503).json({ error: 'Dashboard database is unavailable.' });
  }
}
