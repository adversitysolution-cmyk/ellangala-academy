# Environment manifest (OPS-01)

Recorded 29 Dec 2026 (IST). Scope: local machine only. No staging environment
was provided; nothing in this work touched ellangala.com except read-only,
low-rate GET requests for evidence.

| Item | Value |
|---|---|
| Repository | adversitysolution-cmyk/ellangala-academy (private) |
| Base branch / commit | `main` @ `99ea5e6` (PR #55) |
| Feature branch | `claude/zen-sagan-ve87rh` (not deployment-triggering; only pushes to `main` deploy) |
| Deployment trigger | `.github/workflows/deploy.yml`: push to `main` or manual dispatch → SSH to VPS → `npm ci`, `vite build`, prerender, swap `dist`, `pm2 restart`. **Not run.** |
| Production stack | nginx (TLS, gzip, HTTP→HTTPS) → Express 5 (`server/index.js`, PM2) serving the Vite build, prerendered snapshots (`dist/prerendered`) and SSR head tags (`server/lib/pageMetadataResolver.js`); MySQL; Postfix/SMTP; Razorpay |
| Frontend | React 18 SPA, react-router 7, react-helmet-async, Vite 6; legacy theme JS (jQuery, WOW, Owl, Odometer) loaded on demand |
| Node / npm | v22.23.5 / 10.9.9; installed with `npm ci` from `package-lock.json` |

## Isolation proof

| Risk | Local state | Evidence |
|---|---|---|
| Live database | Not configured (`DB_HOST`/`DB_USER`/`DB_NAME` unset, no `.env`) → `server/db/pool.js` exports `pool = null`, JSON/seed fallback | Server log: "Running in DB-free / static mode (MySQL pool not configured)" |
| Email | `SMTP_HOST` unset → nodemailer targets `localhost:25`; nothing listens there; send fails closed | `server/lib/mailer.js` |
| Payments | No Razorpay keys | `server/lib/razorpay.js` |
| Private data / tracked data files | `ACADEMY_PRIVATE_DATA_DIR` set to a temp dir for every local server; tests restore tracked `server/db/*.json` on exit (`server/test-helpers/restoreDataFilesOnExit.mjs`) | `git status` clean after runs |
| Analytics | Clarity starts only on hostname `ellangala.com`; GA/GTM not fired from localhost runs used for measurement | `src/analytics/clarity.js` |
| Registrations | Not submitted anywhere (no form submissions in any test) | — |

## Local production-equivalent setup used for measurements

1. `npx vite build` then `npm run prerender` (Chromium at `/opt/pw-browsers/chromium`).
2. `node server/index.js` with `ACADEMY_DIST_DIR` pointing at that build.
3. A small gzip proxy in front of it, standing in for production nginx gzip
   (without it, local CSS/JS were 4–7× larger than production and FCP was
   8.7 s instead of the 1.3 s measured on ellangala.com).

Local data is the seed/JSON fallback, so a few database-only pages (e.g. the
PERMA article) do not exist locally; equivalent templates were measured instead.
