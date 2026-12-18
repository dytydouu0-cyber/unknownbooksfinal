import type { VercelRequest, VercelResponse } from '@vercel/node';
import { issueAdminSession, setAdminCookie, verifyAdminPassword } from '../../server/auth';
import { methodNotAllowed, requireJsonBody } from '../../server/http';
import { enforceRateLimit } from '../../server/rate-limit';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  if (!await enforceRateLimit(req, res, 'admin-login', 6, 900)) return;
  const body = requireJsonBody(req);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  const expectedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const hash = process.env.ADMIN_PASSWORD_HASH;
  if (!expectedEmail || !hash || !process.env.SESSION_SECRET) return res.status(503).json({ error: 'Admin credentials are not configured on the server.' });
  if (email !== expectedEmail || !verifyAdminPassword(password, hash)) return res.status(401).json({ error: 'Email or password is incorrect.' });
  try {
    const session = issueAdminSession(expectedEmail);
    setAdminCookie(res, session.token, session.maxAge);
    return res.status(200).json({ authenticated: true });
  } catch (error) {
    console.error('Admin session error:', error);
    return res.status(503).json({ error: 'Admin session signing is not configured correctly.' });
  }
}
