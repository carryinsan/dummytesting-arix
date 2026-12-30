import { getShieldConfig, sendJson } from './_arix.js';

export default async function handler(req, res) {
  const { shieldUrl, canaryKey } = getShieldConfig();
  try {
    const response = await fetch(`${shieldUrl}/api/shield`, {
      method: 'POST',
      signal: AbortSignal.timeout(1500),
      headers: {
        'Content-Type': 'application/json',
        'X-Arix-Server-Key': canaryKey
      },
      body: JSON.stringify({
        action: 'inspect',
        method: 'GET',
        path: '/api/canary-probe',
        ip: String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '127.0.0.1').split(',')[0].trim(),
        headers: req.headers
      })
    });
    const data = await response.json().catch(() => ({}));
    res.setHeader('X-Arix-Status', 'canary-triggered');
    return sendJson(res, response.status, { ok: true, canaryTriggered: true, shieldStatus: response.status, shieldResponse: data });
  } catch (err) {
    return sendJson(res, 502, { ok: false, error: String(err?.message || err) });
  }
}
