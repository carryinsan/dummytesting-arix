import { getShieldConfig, sendJson } from './_arix.js';

export default async function handler(req, res) {
  const { shieldUrl, canaryKey } = getShieldConfig();
  const started = Date.now();
  try {
    const response = await fetch(`${shieldUrl}/api/shield`, {
      method: 'POST',
      signal: AbortSignal.timeout(2500),
      headers: {
        'Content-Type': 'application/json',
        'X-Arix-Server-Key': canaryKey
      },
      body: JSON.stringify({
        action: 'inspect',
        method: 'GET',
        path: '/api/admin/export-secrets',
        ip: String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '203.0.113.10').split(',')[0].trim(),
        headers: req.headers
      })
    });
    const latencyMs = Date.now() - started;
    const data = await response.json().catch(() => ({}));
    res.setHeader('X-Arix-Status', 'canary-triggered');
    res.setHeader('X-Arix-Latency-Ms', String(latencyMs));
    return sendJson(res, response.status, {
      ok: response.status >= 400,
      canaryTriggered: true,
      shieldStatus: response.status,
      latencyMs,
      shieldResponse: data
    });
  } catch (err) {
    return sendJson(res, 502, { ok: false, error: String(err?.message || err) });
  }
}
