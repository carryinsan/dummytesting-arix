import { getShieldConfig, sendJson } from './_arix.js';

export default async function handler(req, res) {
  const { shieldUrl, secretKey, liveKey } = getShieldConfig();
  return sendJson(res, 200, {
    ok: true,
    shieldUrl,
    liveKey: liveKey || null,
    liveKeyConfigured: Boolean(liveKey),
    secretKeyConfigured: Boolean(secretKey)
  });
}
