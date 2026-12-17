import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const COOKIE_NAME = 'ub_admin_session';
const SESSION_TTL_SECONDS = 8 * 60 * 60;

type SessionPayload = { email: string; exp: number; nonce: string };

export function verifyAdminPassword(password: string, encodedHash: string) {
  const [scheme, salt, expectedHex] = encodedHash.split('$');
  if (scheme !== 'scrypt' || !salt || !expectedHex) return false;
  const actual = scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

function sign(payload: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error('SESSION_SECRET must be set to a random value of at least 32 characters.');
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

export function issueAdminSession(email: string) {
  const payload: SessionPayload = { email, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS, nonce: randomBytes(12).toString('hex') };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const token = `${encoded}.${sign(encoded)}`;
  return { token, maxAge: SESSION_TTL_SECONDS };
}

function getCookie(req: VercelRequest, name: string) {
  const header = req.headers.cookie || '';
  const match = header.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : '';
}

export function adminSession(req: VercelRequest): SessionPayload | null {
  const token = getCookie(req, COOKIE_NAME);
  const [encoded, signature] = token.split('.');
  if (!encoded || !signature) return null;
  try {
    const expectedSignature = Buffer.from(sign(encoded));
    const receivedSignature = Buffer.from(signature);
    if (expectedSignature.length !== receivedSignature.length || !timingSafeEqual(expectedSignature, receivedSignature)) return null;
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!payload.email || payload.email !== process.env.ADMIN_EMAIL || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch { return null; }
}

export function requireAdmin(req: VercelRequest, res: VercelResponse) {
  const session = adminSession(req);
  if (!session) { res.status(401).json({ error: 'Administrator authentication required.' }); return null; }
  return session;
}

export function setAdminCookie(res: VercelResponse, token: string, maxAge: number) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`);
}

export function clearAdminCookie(res: VercelResponse) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`);
}
