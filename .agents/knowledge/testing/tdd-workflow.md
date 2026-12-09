# Test-Driven Development (TDD) & Regression Ratchet Workflow

## 1. The Red-Green-Refactor Cycle

```text
[ 1. RED ]      -> Write failing test asserting one Acceptance Criterion
     |
     v
[ 2. GREEN ]    -> Write minimal compliant production code to pass
     |
     v
[ 3. REFACTOR ] -> Improve structure/clarity while keeping all tests green
     |
     +----------> Repeat for next scenario (SCN-XX)
```

1. **RED:** Write one focused test targeting a concrete behavior or edge case. Run it and confirm it **fails for the expected assertion reason** (not a syntax or import error).
2. **GREEN:** Implement the simplest production code that satisfies the test and architectural boundaries—no premature generalization.
3. **REFACTOR:** Clean naming, remove duplication, enforce lint/static analysis (`0` warnings), and re-verify the full affected suite.
4. **Verification Gate:** Never mark a Story or task `Verified` without real passing test runner output and zero static analysis errors.

---

## 2. Regression-First Bug Fixing (Ratchet Rule)

For every bug or audit finding:
1. Reproduce it with a **new automated test** that fails on the current code.
2. Apply the minimal root-cause fix.
3. Confirm the new regression test and existing suite both pass.
4. Keep the regression test permanently in the suite so the bug can never silently return.

---

## 3. Behavior-Driven Naming & Structure (AAA)

* **Naming:** Use `should_<expected_outcome>_when_<condition>` or `given_<context>_when_<action>_then_<result>`.
* **Structure:** Keep **Arrange -> Act -> Assert** visually distinct. One logical assertion per test case (multiple assertions allowed when validating properties of one returned value/state).
* **Assert Outcomes, Not Internals:** Verify returned values, persisted state, emitted events, or rendered UI—not private fields or internal helper call counts.
