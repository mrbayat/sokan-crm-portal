# Senior Code Review Guide & Verification Checklist

## 1. Review Principles

Code review is an evidence-based quality gate protecting correctness, security, architecture, and maintainability.
* Review **verbatim diffs** (never rely on summaries or compressed output).
* Verify **actual execution evidence** (tests, lint, typecheck, build artifacts) rather than assuming code works by inspection alone.

---

## 2. Structured Review Checklist

### A. Architecture & Boundaries
- [ ] Respects layer boundaries (Domain has zero UI/ORM/HTTP imports)?
- [ ] Dependencies injected via abstractions/DI tokens (no hidden globals or hardcoded host coupling)?
- [ ] Follows existing repo conventions, naming, and state-management patterns?
- [ ] Free of SRP/OCP/DIP violations and unnecessary speculative abstractions?

### B. Correctness & Edge Cases
- [ ] Null, undefined, empty collections, and zero/negative/max boundaries handled?
- [ ] All async promises/futures awaited, cancelled/disposed properly, and errors handled (zero swallowed exceptions)?
- [ ] Concurrent writes, double-clicks, or retries protected against race conditions?
- [ ] Localization, RTL/bidi layout, and timezone/calendar edge cases preserved (when applicable)?

### C. Security & Data Integrity
- [ ] Every external input validated at the boundary with a strict schema/DTO (whitelist)?
- [ ] Queries parameterized; zero string concatenation into SQL/shell commands?
- [ ] Object-level authorization (BOLA/IDOR) enforced server-side on every resource access?
- [ ] Zero secrets, tokens, or raw PII written to code, responses, or logs?

### D. Performance & Resources
- [ ] Zero N+1 queries, unbounded scans, or missing indexes on filtered/joined columns?
- [ ] Streams, subscriptions, timers, DB connections, and file handles reliably closed/disposed?
- [ ] Heavy allocations, redundant rebuilds/re-renders, or large payloads avoided in hot paths?

### E. Verification & Tests
- [ ] Acceptance Criteria and failure paths explicitly covered by automated tests?
- [ ] Tests assert observable behavior (not brittle internal call counts)?
- [ ] Every fixed bug includes a permanent regression test that fails before the fix?
- [ ] Zero stubs, fake persistence, unrequested mocks, or `TODO`-only production paths?

---

## 3. Finding Severity Tiers

* **`[BLOCKER]`:** Broken contract, security vulnerability, data loss/corruption, missing required verification, or severe architectural breach. Must be resolved before merge.
* **`[SHOULD_FIX]`:** Meaningful maintainability, reliability, or performance gap. Fix now or record explicit non-security risk acceptance.
* **`[NIT]`:** Minor naming, clarity, or stylistic improvement. Non-blocking; log to backlog if deferred.
