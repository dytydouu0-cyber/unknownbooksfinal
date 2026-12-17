import { createHmac } from 'node:crypto';
import { safeEqualHex } from './http';

const apiRoot = 'https://api.razorpay.com/v1';
function credentials() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) throw new Error('Razorpay is not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET on the server.');
  return { keyId, keySecret };
}

async function razorpayFetch(path: string, init: RequestInit = {}) {
  const { keyId, keySecret } = credentials();
  const response = await fetch(`${apiRoot}${path}`, {
    ...init,
    headers: {
      Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = (data as { error?: { description?: string } }).error?.description || `Razorpay request failed (${response.status}).`;
    throw new Error(message);
  }
  return data as Record<string, unknown>;
}

export async function createRazorpayOrder(input: { amount: number; currency: string; receipt: string; notes: Record<string, string> }) {
  return razorpayFetch('/orders', { method: 'POST', body: JSON.stringify({ amount: input.amount, currency: input.currency, receipt: input.receipt, notes: input.notes }) });
}

export async function fetchRazorpayPayment(paymentId: string) {
  return razorpayFetch(`/payments/${encodeURIComponent(paymentId)}`);
}

export function verifyCheckoutSignature(orderId: string, paymentId: string, signature: string) {
  const { keySecret } = credentials();
  const expected = createHmac('sha256', keySecret).update(`${orderId}|${paymentId}`).digest('hex');
  return safeEqualHex(expected, signature);
}

export function verifyWebhookSignature(rawBody: Buffer, signature: string) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) throw new Error('RAZORPAY_WEBHOOK_SECRET is not configured.');
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  return safeEqualHex(expected, signature);
}

export function publicRazorpayKey() {
  const { keyId } = credentials();
  return keyId;
}
