import { protectWithArix, readBody, sendJson } from './_arix.js';

const ORDERS = [
  { id: 'ord_1001', item: 'Mechanical Keyboard', total: 129, status: 'shipped' },
  { id: 'ord_1002', item: 'USB-C Dock', total: 89, status: 'processing' }
];

export default async function handler(req, res) {
  const body = req.method === 'POST' ? await readBody(req) : null;
  const check = await protectWithArix(req, res, body);
  if (!check.allowed) return;

  if (req.method === 'POST') {
    return sendJson(res, 201, {
      ok: true,
      order: { id: `ord_${Date.now()}`, item: String(body?.item || 'Sample Item'), status: 'created' },
      shield: check.decision || null
    });
  }
  return sendJson(res, 200, { ok: true, orders: ORDERS, shield: check.decision || null });
}
