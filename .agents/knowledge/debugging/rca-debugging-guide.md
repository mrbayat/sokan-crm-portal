# Root Cause Analysis (RCA) & Incident Debugging Playbook

## 1. Evidence-First Debugging (Never Guess-and-Patch)

Never apply speculative trial-and-error edits to silence a symptom. Prove the mechanism of failure with observable evidence before changing production code.

---

## 2. Five-Step Systematic RCA Methodology

### Step 1: Capture & Reproduce Deterministically
* Collect exact failure artifacts: full stack trace, error code, request/input payload, runtime/SDK versions, lockfile state, and environment config.
* Build a minimal deterministic reproduction (ideally a failing unit/integration test). If intermittent (Heisenbug), isolate timing, concurrency, timezone/locale, or caching state.

### Step 2: Narrow & Isolate (Binary Search)
* **Temporal isolation:** Use `git bisect` (or inspect recent commits/migrations) to locate the exact introducing change.
* **Spatial isolation:** Check layer boundaries sequentially (UI/Client -> Transport/API -> Application/Auth -> Domain -> DB/External) using real logs/traces rather than assumptions.

### Step 3: Root Cause Analysis (5 Whys)
* Separate the **symptom** (e.g., `NullPointerException` or `500`) from the **root cause** (e.g., missing transaction lock, unvalidated nullable API field, stale cache key, wrong DI scope).
* Ask "Why?" iteratively until reaching the systemic invariant or boundary violation.

### Step 4: Minimal Fix + Permanent Regression Guard
* Confirm the reproduction test fails before the fix.
* Implement the smallest clean fix at the true root cause (not a defensive band-aid at a downstream caller).
* Run the regression test plus neighboring integration/regression suites.

### Step 5: Systemic Prevention
* Ask: Could a stricter type, schema constraint, DB constraint, lint rule, or architectural gate prevent this entire class of defect automatically? Add it when practical.

---

## 3. Specialized Triage Checklists

* **Concurrency / Race Conditions:** Check non-atomic read-modify-write sequences, missing DB unique constraints/locks, uncancelled stale async UI requests, and shared mutable singletons.
* **Memory Leaks & Resource Exhaustion:** Inspect unclosed subscriptions/streams/listeners, unbounded in-memory caches, retained closures, and unclosed DB cursors/connections.
* **Performance Regressions:** Verify functional correctness first (0 mismatches), then **profile with real measurements** (`EXPLAIN ANALYZE`, flamegraphs, DevTools timeline) before optimizing.
