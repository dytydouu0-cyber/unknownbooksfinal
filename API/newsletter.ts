import type { VercelRequest, VercelResponse } from '@vercel/node';
import { randomUUID } from 'node:crypto';
import { db } from '../server/db';
import { isEmail, methodNotAllowed, requireJsonBody } from '../server/http';
import { enforceRateLimit } from '../server/rate-limit';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  if (!await enforceRateLimit(req, res, 'newsletter', 5, 3600)) return;
  const body = requireJsonBody(req);
  if (typeof body?.website === 'string' && body.website.trim()) return res.status(200).json({ subscribed: true });
  const email = body?.email;
  if (!isEmail(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  try {
    await db()`INSERT INTO newsletter_subscriptions (id, email, created_at) VALUES (${randomUUID()}, ${email.toLowerCase()}, NOW()) ON CONFLICT (email) DO NOTHING`;
    return res.status(201).json({ subscribed: true });
  } catch (error) {
    console.error('Newsletter error:', error);
    return res.status(503).json({ error: 'Newsletter storage is not configured yet.' });
  }
}
