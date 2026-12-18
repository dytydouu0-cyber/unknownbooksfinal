import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db } from '../../server/db';
import { fetchRazorpayPayment, verifyCheckoutSignature } from '../../server/razorpay';
import { sendOrderEmail } from '../../server/email';
import { methodNotAllowed, requireJsonBody } from '../../server/http';
import { randomUUID } from 'node:crypto';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  const body = requireJsonBody(req);
  if (!body || typeof body.razorpay_order_id !== 'string' || typeof body.razorpay_payment_id !== 'string' || typeof body.razorpay_signature !== 'string') {
    return res.status(400).json({ error: 'Payment verification details are incomplete.' });
  }
  try {
    if (!verifyCheckoutSignature(body.razorpay_order_id, body.razorpay_payment_id, body.razorpay_signature)) {
      return res.status(400).json({ error: 'Payment signature is invalid.' });
    }
    const sql = db();
    const [order] = await sql`SELECT id, order_reference, amount_minor, currency, customer_email, payment_status FROM orders WHERE razorpay_order_id = ${body.razorpay_order_id} LIMIT 1`;
    if (!order) return res.status(404).json({ error: 'The related order could not be found.' });
    if (order.payment_status === 'captured') return res.status(200).json({ verified: true, orderReference: order.order_reference });

    const payment = await fetchRazorpayPayment(body.razorpay_payment_id);
    if (payment.order_id !== body.razorpay_order_id || String(payment.amount) !== String(order.amount_minor) || payment.currency !== order.currency) {
      return res.status(400).json({ error: 'The payment details do not match this order.' });
    }
    if (payment.status !== 'captured') {
      if (payment.status === 'failed') await sql`UPDATE orders SET payment_status = 'failed', updated_at = NOW() WHERE id = ${order.id}`;
      return res.status(409).json({ error: payment.status === 'authorized' ? 'Payment is authorised but not yet captured. The order will update after Razorpay confirms capture.' : 'Payment has not been captured. The order is not confirmed.' });
    }

    
const orderId = String(order.id);
const razorpayOrderId: string = body.razorpay_order_id;
const razorpayPaymentId: string = body.razorpay_payment_id;
const amountMinor: number = Number(payment.amount);
const currency: string = String(payment.currency);

await sql.begin(async (tx) => {
  await tx`
    INSERT INTO payments (
      id, order_id, razorpay_order_id, razorpay_payment_id,
      amount_minor, currency, status
    )
    VALUES (
      ${randomUUID()}, ${orderId}, ${razorpayOrderId},
      ${razorpayPaymentId}, ${amountMinor}, ${currency}, 'captured'
    )
    ON CONFLICT (razorpay_payment_id) DO NOTHING
  `;

  await tx`
    UPDATE orders
    SET payment_status = 'captured',
        fulfilment_status = 'paid',
        updated_at = NOW()
    WHERE id = ${orderId}
      AND payment_status <> 'captured'
  `;

  await tx`
    INSERT INTO fulfilments (id, order_id, status)
    VALUES (${randomUUID()}, ${orderId}, 'paid')
    ON CONFLICT (order_id) DO NOTHING
  `;
});


    const amount = (Number(order.amount_minor) / (['JPY','KRW'].includes(String(order.currency)) ? 1 : 100)).toFixed(['JPY','KRW'].includes(String(order.currency)) ? 0 : 2);
    await sendOrderEmail({ to: String(order.customer_email), orderReference: String(order.order_reference), amount, currency: String(order.currency) }).catch((error) => console.error('Order email could not be sent:', error));
    return res.status(200).json({ verified: true, orderReference: order.order_reference });
  } catch (error) {
    console.error('Payment verification error:', error);
    return res.status(500).json({ error: 'Payment verification is temporarily unavailable. Do not retry payment until the order status is checked.' });
  }
}
