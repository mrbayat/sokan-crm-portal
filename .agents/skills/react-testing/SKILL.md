---
name: react-testing
description: Production behavior-driven React component and integration testing from Day 1 with Vitest, React Testing Library (RTL), userEvent, MSW network mocking, and renderWithProviders harness (adapts to existing Jest setups on brownfield).
---

# React Behavior-Driven Testing

> **Production-First & Brownfield Discipline:** Inspect `package.json` and existing `*.test.*` / `*.spec.*` files first. On **Brownfield** repos, use the installed runner (**Vitest** or **Jest**). On **Greenfield** projects, ALWAYS establish the complete **Vitest + React Testing Library + MSW + `renderWithProviders`** test harness from Day 1—never defer or skip testing infrastructure because a project is new.

## 1. User-Centric Query & Assertion Discipline
- Query elements the way users and assistive technologies interact with them (strict priority):
  1. `getByRole('button', { name: /save/i })`
  2. `getByLabelText(...)` / `getByPlaceholderText(...)`
  3. `getByText(...)`
  4. `getByTestId(...)` *(last resort when no accessible role/label exists)*
- Use `const user = userEvent.setup()` over `fireEvent` for realistic focus, typing, and keyboard flows.
- Assert **observable DOM or network outcomes**, never internal hook implementation details.

## 2. Deterministic Async & Network Isolation
- Intercept HTTP at the network boundary with **MSW (`setupServer`)** rather than mocking `fetch` or internal data hooks.
- Provide a shared `src/test/renderWithProviders.tsx` mounting a fresh `QueryClient({ defaultOptions: { queries: { retry: false } } })`, theme/i18n providers, and router per test; call `server.resetHandlers()` in `afterEach`.
- Never use arbitrary `setTimeout` sleeps; wait with `findBy*` or `waitFor(...)`.
- Always test at least one happy path **and** one failure/validation path (`400`/`401`/`403`/`422`/`500`) for interactive flows.
