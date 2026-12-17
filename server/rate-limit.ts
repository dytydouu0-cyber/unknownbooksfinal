import { createHash } from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db } from './db';

export async function enforceRateLimit(req: VercelRequest, res: VercelResponse, bucket: string, maximum: number, windowSeconds: number) {
  try {
    const forwarded = req.headers['x-forwarded-for'];
    const rawIp = typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : 'unknown';
    const fingerprint = createHash('sha256').update(`${process.env.SESSION_SECRET || 'unknownbooks'}:${rawIp}`).digest('hex');
    const bucketKey = `${bucket}:${fingerprint}`;
    const [row] = await db()`
      INSERT INTO api_rate_limits (bucket_key, window_started_at, hit_count)
      VALUES (${bucketKey}, NOW(), 1)
      ON CONFLICT (bucket_key) DO UPDATE SET
        hit_count = CASE WHEN api_rate_limits.window_started_at <= NOW() - (${windowSeconds} * INTERVAL '1 second') THEN 1 ELSE api_rate_limits.hit_count + 1 END,
        window_started_at = CASE WHEN api_rate_limits.window_started_at <= NOW() - (${windowSeconds} * INTERVAL '1 second') THEN NOW() ELSE api_rate_limits.window_started_at END
      RETURNING hit_count, window_started_at
    `;
    if (Number(row.hit_count) > maximum) {
      const started = new Date(row.window_started_at).getTime();
      const retryAfter = Math.max(1, Math.ceil((started + windowSeconds * 1000 - Date.now()) / 1000));
      res.setHeader('Retry-After', String(retryAfter));
      res.status(429).json({ error: 'Too many requests. Please try again later.' });
      return false;
    }
    return true;
  } catch (error) {
    console.error(`Rate-limit storage error (${bucket}):`, error);
    res.status(503).json({ error: 'This service is temporarily unavailable. Please try again later.' });
    return false;
  }
}
