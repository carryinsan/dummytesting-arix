import { protectWithArix, readBody, sendJson } from './_arix.js';

const demoUsers = new Map([
  ['demo@acme-store.test', { email: 'demo@acme-store.test', role: 'customer' }]
]);

export default async function handler(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
  const body = await readBody(req);
  const check = await protectWithArix(req, res, body);
  if (!check.allowed) return;

  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  if (!email || !password) return sendJson(res, 400, { error: 'Email and password are required.' });

  if (body.mode === 'signup') {
    demoUsers.set(email, { email, role: 'customer' });
    return sendJson(res, 201, { ok: true, mode: 'signup', user: { email, role: 'customer' }, shield: check.decision || null });
  }
  return sendJson(res, 200, { ok: true, mode: 'login', user: { email, role: 'customer' }, shield: check.decision || null });
}
