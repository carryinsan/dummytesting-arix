import { protectWithArix, readRawAndJson, sendJson } from './_arix.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
  const { raw, parsed } = await readRawAndJson(req);
  const check = await protectWithArix(req, res, { body: parsed, rawText: raw });
  if (!check.allowed) return;

  const email = String(parsed.email || '').trim().toLowerCase();
  const password = String(parsed.password || '');
  if (!email || !password) return sendJson(res, 400, { error: 'Email and password are required.' });
  return sendJson(res, 200, {
    ok: true,
    mode: parsed.mode === 'signup' ? 'signup' : 'login',
    user: { email, role: 'customer' },
    latencyMs: check.latencyMs,
    shield: check.decision || null
  });
}
