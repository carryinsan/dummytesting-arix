import { protectWithArix, readRawAndJson, sendJson } from './_arix.js';

// Safe QA probe helper: forwards simulated target paths or headers (e.g. /.env, content-encoding: br)
// directly to ArixShield's /api/shield { action: "inspect" } without executing anything on this server.
export default async function handler(req, res) {
  const url = new URL(req.url || '/', 'http://localhost');
  const targetPath = url.searchParams.get('target') || null;
  const simEncoding = url.searchParams.get('encoding') || null;
  const simHeader = url.searchParams.get('header') || null;
  const { raw, parsed } = req.method === 'POST' ? await readRawAndJson(req) : { raw: '', parsed: null };

  const extraHeaders = {};
  if (simEncoding) extraHeaders['content-encoding'] = simEncoding;
  if (simHeader === 'proto') extraHeaders['x-custom-meta'] = '__proto__.polluted=1';
  if (simHeader === 'pentest') extraHeaders['x-arix-pentest'] = 'forged-unsigned-token';

  const check = await protectWithArix(req, res, {
    body: parsed,
    rawText: raw,
    overridePath: targetPath,
    extraHeaders
  });
  if (!check.allowed) return;

  return sendJson(res, 200, {
    ok: true,
    note: 'ArixShield allowed or observed this probe.',
    simulatedPath: targetPath || req.url,
    latencyMs: check.latencyMs,
    shield: check.decision || null
  });
}
