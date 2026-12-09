---
name: react-server-state
description: Production server-state architecture in React using TanStack Query v5, centralized fetch HTTP client with AbortSignal, RFC 9457 Problem Details error mapping, cache key factories, optimistic rollback, and pagination (adapts to existing SWR/RTK Query/Apollo on brownfield).
---

# React Server State Architecture

> **Production-First & Brownfield Discipline:** Inspect `package.json` first. On **Brownfield** repos already using **RTK Query**, **SWR**, or **Apollo**, implement these patterns natively with that library. On **Greenfield** React apps, ALWAYS use **TanStack Query v5** + a centralized typed `fetch` HTTP client from Day 1—**never** use ad-hoc `useEffect` + raw `fetch` shortcuts.

## 1. Core Architecture Rules
1. **Strict State Separation:** Remote/async server data belongs strictly in the server-state cache; keep **Zustand** (`src/shared/stores/` or `features/<name>/stores/`) and local `useState` strictly for client UI/workspace state with atomic selectors (`useShallow`) and `partialize` persistence whitelists. Never mirror API responses or store auth secrets/tokens/PII in Zustand or `localStorage`.
2. **Centralized HTTP Client & RFC 9457 Errors:** Wrap `fetch` once under `src/shared/api/` with base URL handling, credentials/auth interceptor, timeout/cancellation, and typed **RFC 9457 Problem Details** error normalization.
3. **Centralized Cache Keys / Tags:** Define typed, hierarchical query key factories per feature (`ordersKeys = { all: ['orders'] as const, list: (f: Filter) => [...ordersKeys.all, 'list', f] as const, detail: (id: string) => [...ordersKeys.all, 'detail', id] as const }`).
4. **Request Cancellation:** Always forward `{ signal }` from `queryFn` into `fetch` so rapid filter changes or unmounts cancel stale in-flight requests cleanly.
5. **Explicit UI States:** Handle loading (skeleton), error (recoverable retry), empty collection (actionable), and populated states on every view.

## 2. Mutations, Optimistic Updates & Pagination
- Invalidate the narrowest affected cache scope on settlement, or patch directly (`setQueryData`) when the response returns the canonical entity.
- For **Optimistic Updates**, enforce the 3-step rollback contract: cancel in-flight reads & snapshot previous cache -> apply optimistic patch -> roll back on error and surface typed feedback -> revalidate on settlement.
- Disable submit controls while `mutation.isPending` to prevent duplicate writes.
- Use `placeholderData: keepPreviousData` on paginated tables and `useInfiniteQuery` with `initialPageParam` for cursor-based infinite lists.
- Export reusable `queryOptions({ queryKey, queryFn, staleTime })` factories so queries, prefetching, and cache reads share one typed definition.
