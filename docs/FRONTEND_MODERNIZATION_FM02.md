# FM-02 — BNR Hybrid initial implementation
Base: 8e235f6409bf13943ff12aa48926debf06c19c46; rollback reference backup/pre-frontend-modernization-2026-12-11.
- Shared workspace: grouped role navigation, keyboard drawer (Escape, focus loop/return, background inert), skip link, light/dark palette, compact cards and financial/operational surfaces.
- Public homepage: editorial typography, flatter cards, preserved Drift Wall, brand, media, statistics and registration actions.
- Route-level lazy loading of noncritical pages with a local loading state; no new dependencies.
- Existing endpoints, routes, authorization, form logic, QRIS polling, database and deployment settings unchanged.
- Validation: existing regression workflow plus navigation grouping contract test. Browser visual QA, 320/390/768/1440 viewport checks, all three live portals, axe/Lighthouse measurements, public menu, finance component splitting, removal of legacy CSS and full page-by-page redesign are still pending. No performance claim without benchmark.
