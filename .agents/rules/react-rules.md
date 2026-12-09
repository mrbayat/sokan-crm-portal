---
trigger: glob
globs: ["src/**/*.{ts,tsx,js,jsx}", "vite.config.*", "vitest.config.*"]
description: Scoped React 19 + Vite SPA production architecture, routing, state separation, performance, and testing rules.
---

# Pure React 19 SPA Rules (`stacks/react`)

- **Inspect Manifests First:** Check `package.json` for exact React, Router, UI system, Query, and build tool versions. Never introduce Next.js (`next/*`, `'use server'`) APIs into a pure React SPA.
- **Production-First Greenfield:** Never use simplified/toy shortcuts on new projects. Use Feature-Based architecture (`src/app`, `src/features/*`, `src/shared`, `src/test`), React Router v7 (`react-router` with `createBrowserRouter` + `route.lazy`), TanStack Query v5 + centralized `fetch` client (`AbortSignal` + RFC 9457), and Vitest + RTL + MSW from Day 1.
- **State Boundaries:** Keep remote API data strictly in TanStack Query (or existing query layer), shareable filters/pagination/tabs in URL (`useSearchParams`), and form state in the form engine. Use **Zustand** (`src/shared/stores/` or `features/<name>/stores/`) strictly for shared client UI/workspace state (`themeMode`, `sidebarCollapsed`, mobile drawers, active workspace) with atomic selectors (`useShallow` for multi-field picks), `partialize` when persisting, and `reset()` on logout/test teardown; NEVER store API responses, URL state, form fields, or auth secrets/PII in Zustand or `localStorage`. Enforce via ESLint `no-restricted-imports` in `src/shared/stores/`. Avoid `useEffect` for derived state.
- **Single UI System Hygiene:** Keep components small and composable; avoid `any` casts; commit to one exclusive UI system (never mix competing UI libraries; enable `--with-antd` when using Ant Design).
- **Verification Floor:** Run `tsc --noEmit`, linter, and targeted Vitest/RTL tests (`--run`) before declaring completion.
- **Upstream Skill Scope:** When referencing upstream `react-best-practices`, apply client rendering/waterfall/bundle rules and skip Next.js-only directives (`next/dynamic`, RSC, Server Actions).
