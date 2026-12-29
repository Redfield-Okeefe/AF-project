# BNR Public Refinement Implementation Plan
> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax.
**Goal:** Deliver the approved public UI package in one release.
**Architecture:** Public QueryClient shares media/program caches. Decorative CSS photo wall is composited and paused offscreen. Keep private layout and APIs unchanged.
**Tech Stack:** React, Vite, TanStack Query, existing CSS, node:test, Playwright.
**Spec:** docs/superpowers/specs/2026-12-29-public-refinement-design.md

## Global Constraints
No new dependency; retain logo, two cards, URL routes, pagination 12, both themes, owner approval, manual payment decisions and backup.
## Review Focus
Empty or failed gallery, deleted media, small viewports, reduced motion, invalid program selections, placeholder links, modal keyboard focus.
## Implementation
- [ ] Add unit tests for normalized gallery data, real-vs-illustration precedence, thumbnail limit, empty/invalid data, program formatting, safe contacts, titles.
- [ ] Implement gallery model and public query provider/hook; build scoped hero/gallery/program sections, CSS photo wall, no duplicate API.
- [ ] Align registration with program list and owner approval; update page titles, navigation, contacts, news semantics; preserve account flows.
- [ ] Add public browser regression (fixture API; 320/390/768/1440, themes, pagination, focus, failed media and no production mutations).
- [ ] Run unit tests/build and browser tests when runtime exists; verify GitHub backup, publish one release and confirm deployed target if access permits.
