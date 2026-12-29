import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// PERF-01. Prerendered pages arrive with the full page already in #root
// (scripts/prerender.mjs). The app mounts with createRoot, and the route
// components are lazy, so the router's Suspense committed an empty fallback
// first: the visible page was wiped for 1-3 s on a mid-range phone until the
// route chunk loaded, then painted again. That second paint became the
// page's LCP (4.5-8 s in lab runs) and the blank gap was visible to users.
//
// Keep the prerendered page on screen instead: capture it before React
// mounts and use it as the Suspense fallback for that first route only.

let snapshot = null;

export function captureInitialPageSnapshot() {
  if (typeof document === 'undefined' || window.__PRERENDER__) return;
  const page = document.getElementById('root')?.querySelector(':scope > .page-wrapper');
  if (page) snapshot = { path: window.location.pathname, html: page.outerHTML };
}

export function InitialPageFallback() {
  const { pathname } = useLocation();
  if (!snapshot || snapshot.path !== pathname) return null;
  // display: contents keeps the snapshot's own layout (no extra box).
  return <div style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: snapshot.html }} />;
}

// Pages that fetch their data after mounting (blog article, event) show the
// snapshot in their loading state too, instead of a blank page.
export function hasInitialPageSnapshot(pathname) {
  return Boolean(snapshot && snapshot.path === pathname);
}

// Rendered next to <Routes>: drops the snapshot on the first navigation to
// another path, so it is never shown for a different (or revisited) page.
export function ReleaseInitialPageSnapshot() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (snapshot && snapshot.path !== pathname) snapshot = null;
  }, [pathname]);
  return null;
}
