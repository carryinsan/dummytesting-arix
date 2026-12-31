# ArixShield Ultra-Brutal 120-RPM Live Stress Arena v2.0

Zero-dependency Vercel Hobby (Free Tier) customer storefront and 16-suite live stress-test engine targeting `https://arix-shield.vercel.app`.

## What's Upgraded in v2.0
- **120-RPM Token-Bucket Governor (Default Mode):** Paces all non-flood suites at `<= 120 req/min` (2 req/sec) with a live rolling 60-second RPM gauge so Vercel Hobby (`maxDuration: 10`, 2 functions) and Upstash Free Tier stay rock-steady with zero burst throttling.
- **16 Exhaustive Live Suites:** Expands from 12 to 16 suites covering auth/key fuzzing, DOM/storage secret hygiene, 33 OWASP/NoSQL/SQLi/XSS/CMDi/SSRF/SSTI/XXE vectors, 14 parser/Unicode/60KB/prototype-pollution crash tests, 12 P0/P1/header-spoof/1KB-ReDoS regressions, randomized-IP exact 120-RPM rate-limit boundary + CGNAT `/24` + XFF-spoof proof, 12 honeypot/hidden-surface/isolation checks, 8 AI/jailbreak/tool-hijack/exfil checks, 22 tricky benign false-positive tests (including PUT/PATCH/DELETE), sustained mixed concurrency, dual fail-open survival (GET + checkout POST), security header hygiene, credential-stuffing/login SQLi, evasion/encoding matrix (form/text/multipart/comments), header/CRLF/cookie/UA injection, and end-of-run latency drift verification.
- **100% Live & Exportable:** Zero mocks, zero dependencies, 1-click JSON, CSV, and printable HTML/PDF reports.

## Deploy to Vercel Hobby (Free Tier)
```bash
npm run check
vercel --prod
```
Deploy this folder to your **dummy arena** Vercel project (for example `dummytesting-arix`), **not** your main `arix-shield` project.
