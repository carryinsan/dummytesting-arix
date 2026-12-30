import { protectWithArix, readRawAndJson, sendJson } from './_arix.js';

const ORDERS = [
  { id: 'ord_1001', item: 'Mechanical Keyboard', total: 129, status: 'shipped' },
  { id: 'ord_1002', item: 'USB-C Dock', total: 89, status: 'processing' }
];

export default async function handler(req, res) {
  const { raw, parsed } = req.method === 'POST' ? await readRawAndJson(req) : { raw: '', parsed: null };
  const check = await protectWithArix(req, res, { body: parsed, rawText: raw });
  if (!check.allowed) return;

  if (req.method === 'POST') {
    return sendJson(res, 201, {
      ok: true,
      order: { id: `ord_${Date.now()}`, item: String(parsed?.item || 'Sample Item'), status: 'created' },
      latencyMs: check.latencyMs,
      shield: check.decision || null
    });
  }
  return sendJson(res, 200, {
    ok: true,
    orders: ORDERS,
    latencyMs: check.latencyMs,
    shield: check.decision || null
  });
}
