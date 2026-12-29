# Rollback plan (REL-01)

Nothing in this branch has been deployed. If it is later approved, merged and
deployed, this is how to undo it.

## What changes at runtime

| Area | Files | Data / config change |
|---|---|---|
| Redirects (IDX-03, IDX-01) | `server/index.js`, `server/lib/redirectTarget.js`, `server/lib/canonicalRedirects.js` | None |
| 404 head tags (IDX-02) | `server/lib/pageMetadataResolver.js`, `src/seo/SEO.jsx` | None |
| First-load rendering (PERF-01) | `src/main.jsx`, `src/app/router.jsx`, `src/app/initialPageSnapshot.jsx`, `src/pages/BlogDetails.jsx`, `src/features/events/pages/EventDetailsPage.jsx` | None |
| Event display + Event JSON-LD (EVT-01/02) | `src/shared/eventTime.js`, `src/features/events/**`, `src/seo/schemas/schemaGenerators.js`, `src/assets/css/global-responsive.css` | None — stored event records are untouched |
| Counters, footer (TRUST-02, UI-01) | `src/pages/{HomeOne,About,FounderPage}.jsx`, `src/contents/common.content.js` | None |

No database migrations, no content edits, no robots/sitemap/DNS/analytics
changes. A code rollback therefore fully restores the previous behaviour.

## Procedure

1. Prior known-good release: `main` @ `99ea5e6` (current production).
2. Fastest: revert the merge commit on `main` (`git revert -m 1 <merge-sha>`)
   and push; the existing deploy workflow rebuilds, re-prerenders and
   restarts PM2. Previous `dist` is kept until the new build is verified
   (see `.github/workflows/deploy.yml`), so a failed build does not take the
   site down.
3. Partial rollback is possible per commit (each commit is one task ID).
4. Verify after rollback: `/`, `/founder`, `/positive-workshops`,
   `/blog/perma-model-five-pillars-flourishing-life`, `/events/EVT-2026-0006`,
   `/sitemap.xml`, `/robots.txt`, `/about-us` (301), an unknown URL (404).

## Rollback triggers (from the plan, section 14)

- Valid content redirected wrongly, or a page losing intended indexability.
- noindex/robots mistakes, widespread 404/5xx, broken registration or PDFs.
- A page staying stuck on the prerendered snapshot (not becoming
  interactive), or the snapshot showing on a different page than its own.
- Visible regressions on mobile or desktop in the event, blog or home pages.

## Rehearsal

Rehearsed locally: each change was built and measured both with and without
the change from the same base commit (`git stash` of the change, rebuild,
re-run tests). The "without" runs are the rollback state; they build and
pass the pre-existing tests.
