---
name: web-design-guidelines-offline
description: Self-contained offline UI, accessibility (WCAG AA), typography, layout, and UX audit checklist for React and Next.js when WebFetch or online upstream web-design-guidelines cannot be fetched.
---

# Web Design Guidelines (Offline Companion)

> **Boundary Rule:** This is a custom offline companion to `.agents/skills/web-design-guidelines/SKILL.md`. Use the upstream skill when live WebFetch is available; fall back automatically to `references/offline-guidelines.md` when offline, air-gapped, or when WebFetch is disabled.

## Workflow
1. Inspect the target UI files (`.tsx`, `.jsx`, `.css`, `.html`).
2. Load `references/offline-guidelines.md` and audit against every applicable section (Accessibility, Typography & Contrast, Forms & Interaction States, Layout & Responsiveness, Motion & Performance).
3. Report concrete findings strictly in terse `file:line` format (`[BLOCKER]` / `[SHOULD FIX]` / `[NIT]`) with exact remediation.
