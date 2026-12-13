# FM-02.2 — UI feedback refinement
- Light theme: bright orange primary actions with dark foreground; darker orange only for small foreground text. Dark theme maintained.
- Distinct role navigation icons, removed technical environment labels from normal user-facing views.
- Retained warnings for non-real payments and non-persistent previews.
- Shared LoadingState for first fetch, route suspense and inline refresh. Logo orbit and skeleton shimmer; no forced delay. Reduced-motion support.
- CSS-only transitions and route/tab entrance motion; no added dependencies.
- QRIS polling and settlement, API routes, database and business validation unchanged. QRIS checking button has an inline spinner.
- Browser visual review and Lighthouse/accessibility measurement still required. 
