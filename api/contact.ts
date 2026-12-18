import type { VercelRequest, VercelResponse } from '@vercel/node';
import { randomUUID } from 'node:crypto';
import { db } from '../server/db';
import { isEmail, methodNotAllowed, requireJsonBody } from '../server/http';
import { enforceRateLimit } from '../server/rate-limit';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  if (!await enforceRateLimit(req, res, 'contact', 4, 900)) return;
  const body = requireJsonBody(req);
  if (!body) return res.status(400).json({ error: 'Invalid request.' });
  if (typeof body.website === 'string' && body.website.trim()) return res.status(200).json({ saved: true });
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = body.email;
  const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (name.length < 2 || name.length > 100 || !isEmail(email) || subject.length < 2 || subject.length > 120 || message.length < 10 || message.length > 5000) {
    return res.status(400).json({ error: 'Please provide a valid name, email, subject and message (10–5000 characters).'});
  }
  try {
    await db()`INSERT INTO contact_submissions (id, name, email, subject, message, created_at) VALUES (${randomUUID()}, ${name}, ${email}, ${subject}, ${message}, NOW())`;
    return res.status(201).json({ saved: true });
  } catch (error) {
    console.error('Contact form error:', error);
    return res.status(503).json({ error: 'Contact form storage is not configured. Please try again later.' });
  }
}
