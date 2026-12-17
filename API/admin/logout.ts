import type { VercelRequest, VercelResponse } from '@vercel/node';
import { clearAdminCookie } from '../../server/auth';
import { methodNotAllowed } from '../../server/http';

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  clearAdminCookie(res);
  return res.status(200).json({ loggedOut: true });
}
