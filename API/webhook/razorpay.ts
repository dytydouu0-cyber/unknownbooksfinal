import type { VercelRequest, VercelResponse } from '@vercel/node';
import { randomUUID } from 'node:crypto';
import { db } from '../../server/db';
import { getRawBody } from '../../server/http';
import { verifyWebhookSignature } from '../../server/razorpay';

export const config = { api: { bodyParser: false } };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Method not allowed.' }); }
  try {
    const rawBody = await getRawBody(req);
    const signature = req.headers['x-razorpay-signature'];
    if (typeof signature !== 'string' || !verifyWebhookSignature(rawBody, signature)) return res.status(400).json({ error: 'Invalid webhook signature.' });
    const event = JSON.parse(rawBody.toString('utf8')) as Record<string, unknown>;
    const eventId = String(req.headers['x-razorpay-event-id'] || '');
    const eventName = String(event.event || '');
    const payload = event.payload as Record<string, any> | undefined;
    const payment = payload?.payment?.entity as Record<string, any> | undefined;
    const orderEntity = payload?.order?.entity as Record<string, any> | undefined;
    const razorpayOrderId = String(payment?.order_id || orderEntity?.id || '');
    const paymentId = String(payment?.id || '');
    const sql = db();

    if (eventId) {
      const inserted = await sql`INSERT INTO webhook_events (event_id, event_type, processed) VALUES (${eventId}, ${eventName}, FALSE) ON CONFLICT (event_id) DO NOTHING RETURNING event_id`;
      if (inserted.length === 0) {
        const [prior] = await sql`SELECT processed FROM webhook_events WHERE event_id = ${eventId} LIMIT 1`;
        if (prior?.processed) return res.status(200).json({ received: true, duplicate: true });
      }
    }

    if (eventName === 'payment.captured' || eventName === 'order.paid') {
      const [order] = await sql`SELECT id, amount_minor, currency FROM orders WHERE razorpay_order_id = ${razorpayOrderId} LIMIT 1`;
      if (order && payment && String(payment.status) === 'captured' && Number(payment.amount) === Number(order.amount_minor) && String(payment.currency) === String(order.currency)) {
        await sql.begin(async (tx) => {
          await tx`INSERT INTO payments (id, order_id, razorpay_order_id, razorpay_payment_id, amount_minor, currency, status) VALUES (${randomUUID()}, ${order.id}, ${razorpayOrderId}, ${paymentId}, ${Number(payment.amount)}, ${String(payment.currency)}, 'captured') ON CONFLICT (razorpay_payment_id) DO NOTHING`;
          await tx`UPDATE orders SET payment_status = 'captured', fulfilment_status = 'paid', updated_at = NOW() WHERE id = ${order.id}`;
          await tx`INSERT INTO fulfilments (id, order_id, status) VALUES (${randomUUID()}, ${order.id}, 'paid') ON CONFLICT (order_id) DO NOTHING`;
        });
      }
    } else if (eventName === 'payment.failed' && paymentId) {
      await sql`UPDATE orders SET payment_status = 'failed', updated_at = NOW() WHERE razorpay_order_id = ${razorpayOrderId} AND payment_status <> 'captured'`;
    } else if (eventName.startsWith('refund.')) {
      const refund = payload?.refund?.entity as Record<string, any> | undefined;
      if (refund?.payment_id) await sql`UPDATE payments SET refund_status = ${String(refund.status || eventName)} WHERE razorpay_payment_id = ${String(refund.payment_id)}`;
    }

    if (eventId) await sql`UPDATE webhook_events SET processed = TRUE, processed_at = NOW() WHERE event_id = ${eventId}`;
    return res.status(200).json({ received: true });
  } catch (error) {
    console.error('Razorpay webhook error:', error);
    return res.status(500).json({ error: 'Webhook processing failed.' });
  }
}
