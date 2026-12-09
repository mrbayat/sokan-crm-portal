# AGENTS-REFERENCE.md — On-Demand Deep Governance Reference (v3.4.0)

> **Progressive Disclosure:** Load this file **only** when executing Tier 2–4 Stages 2, 3, 6, or 7, handling mixed user/agent Git files, or writing a Full 9-Item Report. Do **not** load on routine Tier 1 turns or read-only lookups.

---

## 1. Stage 2 Deep Checklist — Architectural Stress-Test & Risk-Adaptive `SCN-XX`

### 4-Point Architectural Stress-Test (Verdict: `CLEAN | CONCERN_RAISED | REVISED_WITH_APPROVAL`)
1. **Boundaries & ADRs:** Layer leaks, circular coupling, shared-library/host-app violations, or `SETTLED` ADR conflicts? *(Use `GRAPHIFY_QUERY_LOG_DISABLE=1 graphify path`/`explain` when `graphify-out/graph.json` exists, then confirm edges in source.)*
2. **Failure Modes:** Worst-case production failure (partial writes, async races, broken migrations, auth bypass, stale state)?
3. **Root Cause vs. Symptom:** Fixing at the owning layer or patching downstream symptoms?
4. **Simplicity:** Smallest coherent architectural footprint without premature abstraction?

**HALT** before Stage 3/4 on material structural flaws and propose a cleaner alternative.

### Risk-Adaptive Scenario Matrix (`SCN-01..SCN-N`)
Freeze numbered scenarios in `implementation-plan.md` before Stage 4, record coverage rationale + excluded cases (for Coverage Horizon), and implement via parameterized/table-driven tests:
- **Simple / independent inputs:** Equivalence Partitioning + Boundary Values
- **Interacting inputs / filters / forms / roles:** Pairwise (`2-way`)
- **High-risk multi-factor interactions:** `3-way` / `t-way` or Exhaustive (small critical domains)
- **Invariants / State machines / IO failures:** Property-based, State-transition, and Fault Injection
- **Allowed Row Statuses:** `PASS | FAIL | BLOCKED | NOT_EXECUTED | NOT_APPLICABLE` *(never count `NOT_APPLICABLE` as `PASS` or `Executed`)*.

---

## 2. Verification Evidence & Canonical Traceability Schema

**Honest Gate Distinction:** For Tier 1–3, verification rests on real tool outputs + Traceability + user approval (never claim an automated Promotion Gate script exists unless installed). Where a project defines a machine validator, enforce its exit-code contract (`0=PASS`, `1=FAIL`, `2=BLOCKED`).

| Requirement Kind | Required Evidence |
| :--- | :--- |
| Domain / Combinatorial (`SCN-XX`) | Unit / parameterized table-driven tests covering invariants, boundaries, and Risk-Adaptive combinations |
| Error Paths (`REQUIRED`) | Negative tests asserting exact rejection, error codes/messages, and post-failure state integrity |
| Contract / Behavioral Replay | Automated contract tests or recorded corpus replay (`0` mismatches) |
| Data / Migrations / Restart | Isolated/ephemeral storage tests; fixture-populated migration upgrade test; write -> close/reload -> read |
| UI / Journey / i18n / RTL | Component tests + isolated E2E; i18n completeness + proportional RTL/LTR & A11y checks |
| Hot Paths / Security | Profile on stated env/dataset strictly after `0` mismatches; AuthZ/AuthN & sanitization checks |

**Canonical Traceability Schema:**
`AC / SCN-XX | Criterion / Scenario | Implementation Path | Test / Evidence Path | Command | Runner Result | Truth State | Error-Path Applicability`

---

## 3. Persistent Artifacts by Tier

Store in the project's configured artifacts directory (default: `_bmad-output/implementation-artifacts/` or `.agents/artifacts/` for non-BMAD Brownfield). Create only artifacts required by the active Tier; absence of non-applicable artifacts is valid.

| Artifact | Tier 1 | Tier 2 | Tier 3 | Tier 4 |
| :--- | :---: | :---: | :---: | :---: |
| `implementation-plan.md` *(Stress-Test + Frozen `SCN-XX` + Manifests)* | No | **Yes** | **Yes** | **Yes** |
| `phase-status.md` *(Truth + Approval States, `SCN-XX`, Review)* | No | **Yes** | **Yes** | **Yes** |
| `handoff.md` *(Cross-session state & next entry point)* | If multi-turn | **Yes** | **Yes** | **Yes** |
| `architecture-decisions.md` *(ADRs: `PROPOSED`/`SETTLED`/`SUPERSEDED`)* | Only if ADR | Only if ADR | Only if ADR | Only if ADR |
| `glossary.md` *(Canonical domain terms)* | No | If needed | **Yes** | **Yes** |
| `traceability-matrix.md` *(Derived view whenever JSON matrix exists)* | In report | **Yes** | **Yes** | **Yes** |

Re-read applicable artifacts + Git state before resuming any turn. Never silently reopen a `SETTLED` ADR without contradictory evidence and user approval.

---

## 4. Git Mixed-Files & Untracked Baseline Protocol

- **Untracked Files Baseline:** Pre-existing untracked files/directories within active scope must have a reproducible baseline manifest (`file type`, `relative path`, and `SHA-256 hash` or `symlink target`); re-check against baseline if modified during execution.
- **Mixed User/Agent Files:** Preserve pre-existing uncommitted user edits, distinguish agent hunks from user hunks, never overwrite ambiguous mixed changes, and never blindly `git add` whole mixed files.
- **Stage 7 Structured Code Review Checklist (Path A — Tier 1–2):** Check readability, cognitive complexity/duplication, layer boundaries, strict types/nullability, resource/lifecycle cleanup, error propagation, security/sanitization, zero secrets/PII, plus platform checks from `.agents/rules/`.
- **Finding Closure Policy:**
  - `BLOCKER`: Mandatory fix + re-verification before closure (trigger Section 1.7 Revocation if prior `Verified` claims break).
  - `SHOULD FIX`: Fix before closure, OR record explicit user risk acceptance (`finding_id`, scope, rationale, user approval — forbidden for security/privacy/data-integrity/gate violations, and never converts `Failed`/`Partial` to `Verified`).
  - `NIT`: Log without expanding scope.

---

## 5. Full 9-Item Report Template *(Tier 3–4 Final Closure, Blocked Stops, or `normal mode`)*

1. **Scope:** Work Item ID, Tier (note escalation), active Phase, exact scope.
2. **Truth & Approval States:** Scoped Truth State + independent `Phase Approval` / `Final Approval` per item/parent.
3. **Governance Loaded:** Exact paths with `READ_AND_APPLIED` / `DISCOVERED` / `UNCONFIRMED` / `NOT_APPLICABLE` / `MISSING`.
4. **Implementation & Manifest:** Modified/created/generated files vs. Git baseline; 0 out-of-scope edits confirmed.
5. **Traceability & Scenario Counts:** Mapped AC/error-path status + exact runner-extracted `Executed / Frozen SCN-XX` (`NOT_APPLICABLE` separate) + coverage rationale.
6. **Verification Executed:** Exact commands, artifact paths, exit codes, and results.
7. **Architectural Check, Code Review & Findings:** Stage 2 verdict, Stage 7 status (`PASSED | CHANGES_REQUIRED | PRE_AUDIT_READY | NOT_APPLICABLE`), `BLOCKER`/`SHOULD FIX`/`NIT`, accepted risks/Revocations, pre-existing debt separate.
8. **Not Done / Unverified & Coverage Horizon:** Remaining work, blockers, excluded cases, what checks could *not* catch.
9. **Next Action & Git State:** Explicit next action (`NEXT_PHASE | STAGE_6 | STAGE_7 | FRESH_SESSION_AUDIT | FINAL_APPROVAL | REMEDIATION`) bound to `HEAD` SHA + read-only Git status.

---

## 7. Engineering Rigor Invariants (Preserved from SOUL Charter)

- **Honest Coverage Horizon:** State explicitly what was executed (`Observed`) versus what remains untested (`Unverified` / `Blocked`). Never extrapolate partial checks into blanket passing claims.
- **Semantic-Trap Rigor:** Test edge cases across locale/RTL/BiDi text, ZWNJ (`U+200C`), locale vs. ASCII digits, timezone/DST/calendar boundaries, signed zero/overflow/decimal rounding, null/empty collections, and idempotency before marking business logic `Verified`.
- **Explicit Tolerances:** Never silently relax assertions or introduce hidden numeric/visual tolerances. Any tolerance or wildcard must be explicitly declared, bounded, and approved via a settled `DEC-XXX` record.
- **Behavioral Equivalence Before Benchmarking:** Prove functional correctness (0 contract/logic mismatches) **before** optimizing performance or comparing token/cost profiles.
