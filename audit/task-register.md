# Task register — SEO/AEO/GEO execution plan v2.0 (29 Dec 2026)

Status vocabulary from the plan (section 0A). "READY FOR STAGING REVIEW" means
implemented and tested locally on the feature branch; nothing is deployed.

| ID | Pri | Status | What was done / why not | Evidence |
|---|---|---|---|---|
| OPS-01 | P0 | PARTIAL | Feature branch, isolated local environment proven (no DB, mail, payments, analytics). No authorised staging environment exists → local production-equivalent build used instead | `environment-manifest.md` |
| BASE-01 | P0 | PARTIAL | Stack inventory; live URL inventory of 93 sitemap URLs + 21 probes (status, redirects, canonical, robots, title, H1, lang, JSON-LD). Search Console / GA4 exports BLOCKED (no access) | `evidence/url-inventory-live-2026-12-29.csv` |
| PERF-01 | P0 | READY FOR STAGING REVIEW (partial) | Root cause found and fixed: prerendered page wiped by an empty Suspense fallback until the route chunk loaded, then repainted (blank 0.8–3.3 s, LCP at the repaint). Remaining causes logged: hero images, web-font swap, oversized below-fold images | `daily/2026-12-29.md` performance table |
| PERF-02 | P0 | NOT STARTED (diagnosis only) | Lab TBT 60–210 ms on measured templates; no field INP access. Legacy jQuery/Owl/WOW init after load is the main candidate | — |
| IDX-01 | P0 | PARTIAL | Two soft 404s found and fixed (`/meditation-music`, `/videos-on-talks`); 404 handling verified on 6 route types. The 28 historical 404 examples need the GSC export | `url-decision-log.md`, `server/seoRouting.test.mjs` |
| IDX-02 | P1 | PARTIAL | 404 pages no longer declare a canonical (server and client). All sitemap pages have exactly one self canonical. 16/4 duplicate groups need GSC examples | same |
| IDX-03 | P1 | PARTIAL | www redirect chains reduced to one app hop; legacy redirects keep query strings. 62 GSC redirect examples need export | same |
| IDX-04 | P1 | PARTIAL | robots.txt reviewed (only admin/login/cart/checkout/demo blocked — consistent with private/utility routes). 8 noindex examples need GSC export | `url-decision-log.md` |
| IDX-05 | P1 | BLOCKED | Needs the 2 GSC example URLs | — |
| MAP-01 | P1 | PARTIAL | All 93 sitemap URLs return 200 with self canonical; no redirects or noindex in the sitemap | inventory CSV |
| CONT-01 | P1 | PARTIAL | `/insights/*` duplicates already 301 to `/blog/*` in one hop; one live page per topic. Snippet rewrites need approval | `url-decision-log.md` |
| CONT-02/03, AEO-01, GEO-01, EDIT-01 | P1–P2 | NOT STARTED | Copy proposals require owner/editor approval and keyword data; no content written | — |
| EVT-01 | P0 | READY FOR STAGING REVIEW (presentation) / BLOCKED (facts) | Removed invented "12 Days", lone "12:00 AM" (midnight) and default language; Event JSON-LD no longer invents 10:00/13:00 times; schema location no longer uses the meeting-link field. The real schedule of EVT-2026-0005 still needs the organiser | `src/shared/eventPresentation.test.js` |
| EVT-02 | P0 | READY FOR STAGING REVIEW (presentation) / BLOCKED (facts) | Description no longer shown twice; pasted non-breaking spaces cleaned; Kannada words no longer split mid-word; duplicated events no longer inherit SEO title/canonical (owner: EVT-2026-0002 is a separate batch — its SEO title needs editing in admin). Schedule/eligibility/FAQ copy needs organiser | same |
| TRUST-02 | P1 | READY FOR STAGING REVIEW (presentation) / BLOCKED (facts) | Counters show the real number in HTML instead of "00". Accuracy of 20000/300/16/17 needs owner confirmation | — |
| UI-01 | P1 | PARTIAL | Footer sentence completed using the site's own existing wording. Final footer/contact copy needs owner | `src/contents/common.content.js` |
| PAR-01, I18N-01, CRO-01, LOCAL-01 | P1–P2 | NOT STARTED / BLOCKED | Require approved copy, translations, registration flow decisions | — |
| SCHEMA-01 | P2 | PARTIAL | Event schema fixed (above). Other types not reviewed yet | — |
| TRUST-01, ANALYTICS-01, MON-01/02 | P2 | BLOCKED | Need reviewer, GA4 and Search Console access | — |
| QA-01 | P0 | READY FOR STAGING REVIEW | 39 unit/integration tests, 30 browser checks, build + prerender, repo SEO scripts — see daily report | `daily/2026-12-29.md` |
| REL-01 | P0 | READY FOR STAGING REVIEW | Review PR opened (not merged); **production release not requested** | `rollback-plan.md`, `daily/2026-12-29.md` |
