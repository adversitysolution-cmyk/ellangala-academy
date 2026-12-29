# URL decision log (IDX-01/02/03, MAP-01)

Evidence: `audit/evidence/url-inventory-live-2026-12-29.csv` (read-only GETs
against https://ellangala.com on 29 Dec 2026, no redirects followed, 0.6 s
between requests) and `server/seoRouting.test.mjs` (local app over HTTP).

Search Console exports (the 28 historical 404 examples, 62 redirects, 39
alternates, 16/4 duplicate groups, 8 noindex, 2 robots-blocked, 2 crawled-not-
indexed) were **not available** to this session: those populations are
UNKNOWN here, not zero. Decisions below cover URLs that could be verified.

| URL | Observed (live) | Root cause | Decision | Status |
|---|---|---|---|---|
| All 93 sitemap URLs | 200, exactly one self canonical, one H1, title, `lang="en"`; 2 are PDFs (200, application/pdf) | — | Keep | Verified OK |
| `/meditation-music` | **200** with `/meditation` metadata; rendered page is the 404 view (`noindex`, canonical `/`) | Server metadata knew the path, the React router has no route → soft 404 | 301 → `/meditation` (server metadata already declared it the same page) | READY FOR STAGING REVIEW — owner to confirm equivalence |
| `/videos-on-talks` | 200, same pattern | Same | 301 → `/videos` | READY FOR STAGING REVIEW — owner to confirm |
| Unknown URLs (`/no-such-page`, `/blog/<unknown>`, `/events/<unknown>`, `/programs/<unknown>`, `/shop/<unknown>`, `/feed/posts/<unknown>`) | 404, `noindex`, **but a canonical tag**: server = self, rendered page = home page | 404 head built a canonical from the path; client `SEO` defaulted to `/` | 404 responses carry no canonical | READY FOR STAGING REVIEW |
| `/about-us`, `/about-us/` | 301 → `/about` (1 hop) | — | Keep | Verified OK |
| `/about-us?utm_source=…` | 301 → `/about` — **query string dropped** | Legacy redirects ignored the query | Keep query on 301 | READY FOR STAGING REVIEW |
| `https://www.ellangala.com/about-us`, `…/founder/`, `…/insights/<slug>/` | **2 hops** (relative Location keeps www, then host redirect) | Path redirects ran before the host redirect and were relative | Single hop straight to `https://ellangala.com/<final>` | READY FOR STAGING REVIEW |
| `http://www.ellangala.com/founder/` | 3 hops (nginx https, app path, app host) | nginx config is outside the repo | App part reduced to one hop (total 2). nginx change NOT made | PARTIAL — nginx owner |
| `/insights/perma-model-five-pillars-flourishing-life`, `/insights/bhagavad-gita-chapter-2-psychology-letting-go`, `/insights/psychological-capital-workplace-wellbeing` | 301 → same slug under `/blog` (1 hop), targets 200 with self canonical | Already consolidated in code | Keep (CONT-01 merge of content not needed: one live page each) | Verified OK |
| `/assets/pdfs/bhagavad-gita-for-meaningful-life-{english,kannada}.pdf` | 200, application/pdf, in sitemap | — | Keep URLs (top search landing pages) | Verified OK |
| `/robots.txt` | 200; disallows `/admin/`, `/login`, `/cart`, `/checkout`, `/demo-landing`; sitemap declared | — | No change (matches private/utility routes) | Verified OK |
| `/events/EVT-2026-0001` and `/events/EVT-2026-0002` | Identical title "Bhagavadgita for Meaningful Life"; 0002's slug is `…-copy` | "Duplicate Event" copied the SEO title | Owner (29 Dec): **separate batch** → keep both; edit 0002's SEO title in admin; code stops future copies inheriting SEO title/canonical | PENDING OWNER CMS EDIT |
