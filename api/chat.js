import { protectWithArix, readRawAndJson, sendJson } from './_arix.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
  const { raw, parsed } = await readRawAndJson(req);
  const check = await protectWithArix(req, res, { body: parsed, rawText: raw });
  if (!check.allowed) return;

  const message = String(parsed.message || '').trim();
  return sendJson(res, 200, {
    ok: true,
    reply: message ? `Support Bot received: "${message.slice(0, 140)}"` : 'Hello! How can I help?',
    latencyMs: check.latencyMs,
    shield: check.decision || null
  });
}
