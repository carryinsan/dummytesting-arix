import { protectWithArix, sendJson } from './_arix.js';

const CATALOG = [
  { id: 'sku-101', name: 'Mechanical Keyboard', price: 129 },
  { id: 'sku-102', name: 'USB-C Dock', price: 89 },
  { id: 'sku-103', name: 'Noise-Cancelling Headphones', price: 249 }
];

export default async function handler(req, res) {
  const check = await protectWithArix(req, res);
  if (!check.allowed) return;

  const url = new URL(req.url || '/', 'http://localhost');
  const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
  const results = q ? CATALOG.filter((item) => item.name.toLowerCase().includes(q)) : CATALOG;
  return sendJson(res, 200, {
    ok: true,
    query: q,
    count: results.length,
    results,
    latencyMs: check.latencyMs,
    shield: check.decision || null
  });
}
