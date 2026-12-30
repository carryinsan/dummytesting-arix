# ArixShield Live Stress-Test & Integration Demo

A zero-dependency Vercel + Node.js interactive console wired to **ArixShield** (`https://arix-shield.vercel.app`) with one-click normal traffic checks, security rule probes, Canary Tripwire testing, and a 25x rapid burst test.

## Deploy to Vercel
1. Push all files to a **private** GitHub repository (since `ARIX_SECRET_...` is pre-configured in `api/_arix.js`).
2. Import into Vercel and deploy (no extra env vars needed, though `ARIX_SHIELD_URL`, `ARIX_LIVE_KEY`, `ARIX_SECRET_KEY`, and `ARIX_CANARY_KEY` override the defaults if set).
3. Open your deployed URL and click **Run All 11 Probes** or **25x Burst Test** while toggling **OBSERVE** vs **ENFORCE** in your ArixShield Command Center.
