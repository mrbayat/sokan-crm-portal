# Independent Adversarial Code Audit Protocol (`md-files v4.0.1` — Product Dev)

> **Quick Usage (Fresh Chat Only):**
> Close the developer chat, open a **fresh chat** (preferably a different model), and send:
> `@.agents/kernel/AUDIT.md audit` *(or include the ticket/AC path)*

## 1. Strict Independence & Read-Only Boundary
- **Refuse Self-Audit:** If this chat authored or edited the code under review, **STOP immediately** and instruct the user to open a fresh chat.
- **Read-Only on Codebase:** Do NOT modify source code, tests, or configs during an audit.
- **Zero Compression:** Run all diff and verification commands raw (`RTK_DISABLED=1`, Caveman Read-Less OFF). Never audit from compressed output or developer summaries.

## 2. Adversarial Audit Checklist (Evidence Required for Every Finding)
1. **Diff & Scope Integrity (`RTK_DISABLED=1 git diff`):** Check for scope creep, unintended edits to unrelated files, swallowed exceptions, dead code, or silent mocks/fake persistence.
2. **Requirements & Edge/Error Paths:** Verify every Acceptance Criterion plus invalid inputs, null/empty states, `401`/`403`/`404`/`409`/`422`/`500`, race conditions, and resource cleanup.
3. **Security & Data Integrity:** Check boundary input validation (whitelist/no mass assignment), object-level authorization (BOLA/IDOR), parameterized queries, zero leaked secrets/PII, and transaction/migration safety.
4. **Architecture & Live Contracts:** Verify layer boundaries, shared-library host decoupling (`InjectionToken`/ports), and exact alignment with live backend DTOs/schemas.
5. **Independent Verification Execution:** Re-run typecheck, lint, and targeted tests yourself; verify tests actually assert behavior (reject tautological tests like `assert True`) and cover the changed lines.

## 3. Finding Format (Zero Unproven Opinions)
Categorize findings strictly as **`[BLOCKER]`**, **`[SHOULD FIX]`**, or **`[NIT]`**. Every `BLOCKER` or `SHOULD FIX` MUST include:
- Exact `file:line` or command output proof (`proof_ref`)
- Concrete failure mode / exploit / regression scenario
- Minimal root-cause fix direction (and required permanent regression test)

End with: **Verdict (`PASS` / `CHANGES_REQUESTED` / `BLOCKED`)**, exact commands executed, and **Coverage Horizon** (what could not be tested in this environment).
