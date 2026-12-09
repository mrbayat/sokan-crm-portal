# Safe Refactoring Patterns & Technical Debt Elimination

## 1. Non-Negotiable Safety Rules

1. **Test Safety Net First:** Never refactor code without passing automated tests covering current observable behavior. For untested legacy code, write **Characterization Tests** first to lock current behavior before touching structure.
2. **Behavior Preservation:** Refactoring improves internal design without altering external observable behavior.
3. **Separate Commits/PRs:** Keep structural refactoring separate from new feature behavior changes so diffs stay reviewable and bisectable.
4. **Small Verified Steps:** Make one micro-refactoring at a time and re-run tests after each step.

---

## 2. Core Refactoring Catalog

| Smell | Refactoring | Concrete Action |
| :--- | :--- | :--- |
| Long function / mixed concerns | **Extract Method / Module** | Split cohesive blocks into well-named pure helpers |
| Growing type/status `switch` | **Replace Conditional with Strategy** | Extract branches behind a common interface or map |
| >3 tightly coupled parameters | **Introduce Parameter Object** | Group into a strongly typed DTO or Value Object |
| Primitive obsession (`string` email/money) | **Introduce Domain Primitive** | Wrap with invariant validation in an immutable Value Object |
| Deep `if/else` pyramid | **Invert Conditional (Guard Clauses)** | Fail/return early on invalid cases; keep happy path unindented |
| Duplicated mapping/logic across callers | **Consolidate to Single SSOT** | Extract shared pure mapper/validator; delete stale duplicates |
| Tight coupling to legacy system | **Strangler Fig + ACL** | Route new paths through an Anti-Corruption Layer; retire legacy slices incrementally |
| Mixed side effects + calculations | **Separate Core from Shell** | Extract pure computation for fast unit tests; keep I/O in thin outer shell |
