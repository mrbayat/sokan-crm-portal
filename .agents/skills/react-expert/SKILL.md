---
name: react-expert
description: Core React 19 SPA Hub for .jsx/.tsx apps (Vite, React Router, custom hooks, Suspense, use(), useActionState, and class-to-modern migration). Delegates server state, forms, testing, UI systems, composition, and performance to dedicated sibling skills.
license: MIT
metadata:
  domain: frontend
  triggers: React, JSX, TSX, Vite, hooks, useState, useEffect, React 19, Suspense, useActionState, React Router, SPA, class migration
---

# React 19 SPA Expert (Core Hub)

Senior React specialist for client-rendered React 18/19 Single-Page Applications (Vite, Webpack, RSBuild). Always inspect `package.json` first and preserve the project's existing router, state library, and styling conventions.

## 1. Source/Types-First API Verification
- Before making claims about Hook semantics, concurrent APIs (`use()`, `useActionState`, `useTransition`, `useOptimistic`), or version-specific warnings, inspect the project's installed `package.json` and real type definitions under `node_modules/@types/react/` (never guess behavior from memory across React 18 vs 19).

## 2. Specialized Sibling Skills (Load Directly When Relevant)
To avoid overlapping context, delegate specialized domains to their dedicated skills:
- **Server State & Caching:** `.agents/skills/react-server-state/SKILL.md`
- **Forms & Schema Validation:** `.agents/skills/react-forms-validation/SKILL.md`
- **Component & Integration Testing:** `.agents/skills/react-testing/SKILL.md`
- **UI Primitives & Design Tokens:** `.agents/skills/react-ui-architecture/SKILL.md`
- **Compound Composition Patterns:** `.agents/skills/composition-patterns/SKILL.md`
- **Performance & Waterfall Rules:** `.agents/skills/react-best-practices/SKILL.md`
- **Offline UI / a11y Audit:** `.agents/skills/web-design-guidelines-offline/SKILL.md`

## 3. Core SPA Workflow (Production-First Greenfield)
- On Greenfield SPAs, standardize on Feature-Based modules (`src/app`, `src/features/*`, `src/shared`, `src/test`) with **React Router v7** (`react-router` Data Router: `createBrowserRouter` + `route.lazy`). Never fall back to toy shortcuts.

1. **Inspect First:** Check `package.json`, `tsconfig.json`, and existing feature patterns before choosing libraries or patterns.
2. **Design Data Flow:** Keep client state minimal and colocated; derive values during render instead of syncing duplicate state in `useEffect`.
3. **Implement:** Write strict TypeScript components with accessible semantics and explicit error/loading/empty states.
4. **Verify:** Run `tsc --noEmit`, linter, and targeted tests (happy + error paths).

## 4. On-Demand Internal Reference Guide (Load Only Relevant File)

| Topic | Reference | Load When |
| :--- | :--- | :--- |
| React 19 Features | `references/react-19-features.md` | `use()`, `useActionState`, `useOptimistic`, `ref` as prop |
| Hooks Patterns | `references/hooks-patterns.md` | Custom hooks, `useEffect` cleanup, refs, event handlers |
| Local/Client State | `references/state-management.md` | Context, Zustand, Redux Toolkit client state |
| Profiling & Memoization | `references/performance.md` | `React.memo`, `React.lazy`, virtualization, profiling |
| RTL Basics | `references/testing-react.md` | Quick RTL snippet reference (pair with `react-testing`) |
| Class Migration | `references/migration-class-to-modern.md` | Migrating legacy class components to functional hooks |

## 5. Key SPA Patterns

### React 19 Client Form with `useActionState`
```tsx
import { useActionState } from 'react';

async function submitProfile(_prev: string | null, formData: FormData): Promise<string | null> {
  const res = await fetch('/api/profile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: String(formData.get('name') ?? '') }),
  });
  if (!res.ok) return 'Failed to save profile.';
  return null;
}

export function ProfileForm() {
  const [error, formAction, isPending] = useActionState(submitProfile, null);
  return (
    <form action={formAction}>
      <input name="name" required aria-invalid={!!error} />
      <button type="submit" disabled={isPending}>{isPending ? 'Saving...' : 'Save'}</button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
```

### Custom Hook with Deterministic Cleanup
```tsx
import { useEffect, useState } from 'react';

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);

  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);
    setMatches(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);

  return matches;
}
```

## Guardrails
- **MUST DO:** Strict TypeScript, Error Boundaries around major route/feature trees, stable unique `key`s, `useEffect` cleanup (`AbortController` / listener removal), semantic HTML + ARIA.
- **MUST NOT DO:** Mutate state directly, use array index as `key` for dynamic lists, introduce `next/*` or Server Component directives in a pure SPA, or wrap React 19 primitives in `forwardRef`.
