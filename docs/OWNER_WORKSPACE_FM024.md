# FM-02.4 — Owner workspace
- Owner Content: announcement composer, search/status filters, news cards/search, media overview. Owner-wide subtle motion and responsive styling. Coach/player portals unchanged except announcement pop-up.
- Global active Owner announcements for all audiences show in both recipient portals, polled every 15 seconds and on focus. Dismissal is browser-local per account, not a read receipt. Targeted notices remain in existing announcement feeds.
- Remove Settings menu; old URL redirects. Finance settings stay in Finance.
- Class card and membership layouts preserved; replace archive action with solid Delete and blue Edit. Old archived records remain accessible and can be reactivated. Owner-only DELETE routes guard all existing references; no cascading deletes, audit log, HTTP 409 on history. No migrations. Never delete live data as a test.
- Improve program, schedule, attendance, coach/player/assessment layouts. Regression tests added; deployment and visual checks required.
