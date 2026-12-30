const DEFAULT_SHIELD_URL = 'https://arix-shield.vercel.app';
const DEFAULT_LIVE_KEY = 'ARIX_LIVE_ZT7X82At7Hzqg3NqiV32JYxg';
const DEFAULT_SECRET_KEY = 'ARIX_SECRET_8xKy1TMcrfV4Hda813Um6qJpvknjuhJPxfyHeM-mVXo';
const DEFAULT_CANARY_KEY = 'ARIX_CANARY_8Lx9ISoJkQ4pVyvYYoHty5FH';

export function getShieldConfig() {
  const shieldUrl = String(process.env.ARIX_SHIELD_URL || DEFAULT_SHIELD_URL).replace(/\/+$/, '');
  const secretKey = String(process.env.ARIX_SECRET_KEY || DEFAULT_SECRET_KEY).trim();
  const liveKey = String(process.env.ARIX_LIVE_KEY || DEFAULT_LIVE_KEY).trim();
  const canaryKey = String(process.env.ARIX_CANARY_KEY || DEFAULT_CANARY_KEY).trim();
  return { shieldUrl, secretKey, liveKey, canaryKey };
}

export async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { return { raw }; }
}

export function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export async function protectWithArix(req, res, body) {
  const { shieldUrl, secretKey } = getShieldConfig();
  if (!secretKey) {
    res.setHeader('X-Arix-Status', 'unconfigured');
    return { allowed: true, status: 200, unconfigured: true };
  }
  const forwardedFor = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const ip = forwardedFor || req.socket?.remoteAddress || '127.0.0.1';
  try {
    const response = await fetch(`${shieldUrl}/api/shield`, {
      method: 'POST',
      signal: AbortSignal.timeout(1500),
      headers: {
        'Content-Type': 'application/json',
        'X-Arix-Server-Key': secretKey
      },
      body: JSON.stringify({
        action: 'inspect',
        method: req.method,
        path: req.url,
        ip,
        headers: req.headers,
        body
      })
    });
    const decision = await response.json().catch(() => ({ allowed: true }));
    res.setHeader('X-Arix-Status', decision.allowed === false ? 'blocked' : (decision.action || 'allow'));
    if (decision && decision.allowed === false) {
      sendJson(res, decision.status || 403, {
        blockedBy: 'ArixShield',
        decision
      });
      return { allowed: false, decision };
    }
    return { allowed: true, decision };
  } catch (err) {
    res.setHeader('X-Arix-Status', 'fail-open');
    return { allowed: true, error: String(err?.message || err) };
  }
}
