# FM-02.3 — Scoped session and academy refinement
Only session verification and Owner Akademi & Kelas are redesigned. Login form, other portals, finance/QRIS, API endpoints and DB data unchanged.
- Session check: loading indicator, no sign-out button during normal check, retry after temporary failure, 12-second abort per request, 15-second periodic checks preserved; confirmed invalid credentials still sign out.
- Academy: removed duplicate page heading, compact tabs/KPIs/filters/cards, semantic action colors, native dialogs for create/edit forms and membership with separate coach/player histories and keyboard focus handling.
- Existing assignment end-date rules, archive/activate and save endpoints retained. No new dependencies.
- CI regression and browser visual review required. No claim of live testing before verification.
