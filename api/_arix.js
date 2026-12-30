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

export async function readRawAndJson(req) {
  if (typeof req.rawBody === 'string') {
    const raw = req.rawBody;
    try { return { raw, parsed: JSON.parse(raw) }; } catch { return { raw, parsed: { raw } }; }
  }
  if (req.body && typeof req.body === 'object') {
    const raw = JSON.stringify(req.body);
    return { raw, parsed: req.body };
  }
  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return { raw: '', parsed: {} };
  try { return { raw, parsed: JSON.parse(raw) }; } catch { return { raw, parsed: { raw } }; }
}

export function extractJsonKeys(rawText, parsed) {
  const keys = new Set();
  if (typeof rawText === 'string' && rawText) {
    const re = /"([^"\\]{1,64})"\s*:/g;
    let m;
    while ((m = re.exec(rawText)) !== null && keys.size < 128) keys.add(m[1]);
  }
  const walk = (node, depth = 0) => {
    if (!node || typeof node !== 'object' || depth > 8 || keys.size >= 128) return;
    if (Array.isArray(node)) {
      for (const item of node.slice(0, 20)) walk(item, depth + 1);
      return;
    }
    for (const k of Object.keys(node)) {
      keys.add(k);
      walk(node[k], depth + 1);
    }
  };
  walk(parsed);
  return [...keys];
}

export function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export async function protectWithArix(req, res, { body = null, rawText = '', overridePath = null, extraHeaders = null } = {}) {
  const { shieldUrl, secretKey } = getShieldConfig();
  const started = Date.now();
  if (!secretKey) {
    res.setHeader('X-Arix-Status', 'unconfigured');
    return { allowed: true, status: 200, latencyMs: 0, unconfigured: true };
  }
  const forwardedFor = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const ip = forwardedFor || req.socket?.remoteAddress || '203.0.113.10';
  const headers = { ...req.headers, ...(extraHeaders || {}) };
  const jsonKeys = extractJsonKeys(rawText, body);

  try {
    const response = await fetch(`${shieldUrl}/api/shield`, {
      method: 'POST',
      signal: AbortSignal.timeout(2500),
      headers: {
        'Content-Type': 'application/json',
        'X-Arix-Server-Key': secretKey
      },
      body: JSON.stringify({
        action: 'inspect',
        method: req.method,
        path: overridePath || req.url,
        ip,
        headers,
        jsonKeys,
        body
      })
    });
    const latencyMs = Date.now() - started;
    const decision = await response.json().catch(() => ({ allowed: true }));
    const statusLabel = decision.allowed === false
      ? (decision.action === 'shadow' ? 'shadow-trap' : 'blocked')
      : (decision.action === 'observe' ? 'observed' : 'allowed');

    res.setHeader('X-Arix-Status', statusLabel);
    res.setHeader('X-Arix-Latency-Ms', String(latencyMs));

    if (decision && decision.allowed === false) {
      sendJson(res, decision.status || 403, {
        blockedBy: 'ArixShield',
        statusLabel,
        latencyMs,
        decision
      });
      return { allowed: false, latencyMs, decision };
    }
    return { allowed: true, latencyMs, decision };
  } catch (err) {
    const latencyMs = Date.now() - started;
    res.setHeader('X-Arix-Status', 'fail-open');
    res.setHeader('X-Arix-Latency-Ms', String(latencyMs));
    return { allowed: true, latencyMs, error: String(err?.message || err) };
  }
}
