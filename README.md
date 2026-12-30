# ArixShield Demo Target App

A zero-dependency Vercel + Node.js demo storefront/API wired to ArixShield using the single `action: "inspect"` cloud check and `arix-client.js` browser sensor.

## Quick Setup (GitHub + Vercel)

1. Push all files in this repository to a new GitHub repo.
2. Import the repo into Vercel and set these 3 Environment Variables:
   - `ARIX_SHIELD_URL` = `https://arix-shield.vercel.app` (your deployed ArixShield URL)
   - `ARIX_LIVE_KEY` = `ARIX_LIVE_...` (your public Frontend Key)
   - `ARIX_SECRET_KEY` = `ARIX_SECRET_...` (your private Backend Key)
3. Deploy and open the site URL. Use the built-in QA console to test normal requests and inspect how ArixShield handles them in **OBSERVE** vs **ENFORCE** mode.
