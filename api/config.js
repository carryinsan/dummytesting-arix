import { getShieldConfig, sendJson } from './_arix.js';

export default async function handler(req, res) {
  const { shieldUrl, secretKey, liveKey, canaryKey } = getShieldConfig();
  return sendJson(res, 200, {
    ok: true,
    shieldUrl,
    liveKeyConfigured: Boolean(liveKey),
    secretKeyConfigured: Boolean(secretKey),
    canaryKeyConfigured: Boolean(canaryKey)
  });
}
