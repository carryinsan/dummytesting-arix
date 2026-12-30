import { protectWithArix, readBody, sendJson } from './_arix.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
  const body = await readBody(req);
  const check = await protectWithArix(req, res, body);
  if (!check.allowed) return;

  const message = String(body.message || '').trim();
  return sendJson(res, 200, {
    ok: true,
    reply: message ? `Support Bot received: "${message.slice(0, 160)}"` : 'Hello! Ask about your order or catalog items.',
    shield: check.decision || null
  });
}
