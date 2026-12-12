# Living Doc & Export Sync Protocol (`SYNC-PROTOCOL v1.3`)

Lean, folder-agnostic protocol for syncing `docs/project-document.md` with live code contracts and generating on-demand PDF/Word exports via MdPersia (`md-files v4.0.10`). Copy into a project as `docs/SYNC-PROTOCOL.md` and pair with a project-local IDE rule (Section 5) without modifying managed `AGENTS.md`.

> **Live Preview Policy:** Do **not** maintain a separate static HTML prototype file. Interactive previews run directly from the implemented application using deterministic mock/seed data (`MSW` or mock mode) to guarantee zero UI/contract drift.

## 1. Artifacts, Metadata (Top 20 Lines) & Pointers

- **`docs/project-document.md`** _(Source of Truth: code & live contracts; Scenarios A1/A2)_:

```html
<!-- doc-meta
version: 1.0.0
last_audited_commit: <FULL_SHA>
last_contract_commit: <FULL_SHA>
-->
```

- **PDF / Word Export:** On-demand only, via `docs/mdpersia-export-guide.md`, `.agents/skills/mdpersia-export/SKILL.md`, or `<md-files>/playbooks/mdpersia_persian_docs_export_guide.md`. If absent, halt and ask the user for the path.
- **Pointers:**
  - `last_audited_commit`: Latest audited `HEAD` (advances even without contractual changes).
  - `last_contract_commit`: `git log -n 1 --format=%H <LAST>..HEAD -- <affected_paths>` (pass new path for `R*`, deleted path for `D`; fallback to `HEAD` + `Truth: Partial` if empty).
- **Bootstrap:** If a pointer is missing or `<FULL_SHA>`, halt and ask the user for the baseline SHA (or confirm initializing to `HEAD`).

## 2. Status Tags, SemVer & Contractual Criteria

- **Status Tags:** `Proposed` (future; **never** delete just because absent in code) | `Implemented` (direct code evidence only) | `Verified` (independent check; `Implemented != Verified`; keep ambiguous/conflicting items `Unverified` and report).
- **SemVer (`doc-meta.version`):** `Major` = breaking API/schema/workflow; `Minor` = compatible feature/optional field/rule; `Patch` = clarification/minor non-breaking fix; **No bump/Changelog** = non-contractual, audit-only advance, or pointer sync for changes already documented via A2.
- **Contractual (Must Update):**
  - _API/Integration:_ endpoints, HTTP methods, headers, auth, request/response shapes, external contracts.
  - _Data/DB:_ shared schemas/DTOs/types, enums, required/optional flags, defaults, migrations, constraints, contract-relevant indexes/relations.
  - _Logic/Validation:_ formulas, min/max, conditional rules, `trackingCode`, error codes (`401`/`403`/`409`/`422`), commercial error copy.
  - _Workflow/Security (`RBAC`/`SoD`):_ roles, permissions, ownership, statuses, transitions, return targets.
  - _Contractual UI & Uploads:_ control type (`Select` -> `Combobox`), localized labels, visibility/enablement rules, routes, upload limits (MIME/size/count/ext).
  - _Lifecycle/Async/Config:_ delete/restore/expiry, retry/timeout/loading/cancellation, feature flags, behavior-affecting defaults.
- **Non-Contractual (Skip):** Pure CSS/Tailwind styling, theme, icons, animations, formatting, lint fixes, internal-only types/refactors, unchanged-behavior tests, and perf tweaks (`useMemo`) not altering observable behavior/timing/access/errors/lifecycle _(lazy loading may be contractual)_.

## 3. Safety Guards & Token Discipline

1. **Pre-Flight (`git status --short --untracked-files=all`)** _(limitation: `assume-unchanged`/`skip-worktree` are hidden)_:
   - **A1 (Post-Commit):** Halt if uncommitted/untracked changes exist outside `docs/` OR in `docs/project-document.md`.
   - **A2 (In-Task):** Dirty tree expected; scope strictly to files touched by the current task.
   - **Ancestry (A1):** `git cat-file -e "<HASH>^{commit}" && git merge-base --is-ancestor "<HASH>" HEAD`. On failure (rebase/squash), halt and ask the user for the base SHA; never scan the whole repo.
2. **Partial Read Only:** Never read the entire document. Use `head -n 20` (metadata) and `grep -n "^##" docs/project-document.md` (sections); read and edit only target line ranges.
3. **Raw ZWNJ-Safe Diffs:** Never use `-w` (hides Persian ZWNJ and UI copy). Always bypass RTK on final contract diffs:
   `RTK_DISABLED=1 git diff --no-ext-diff -M -U1 <BASE> <TARGET> -- <paths>`
4. **Atomic Advance:** Finish all reads, surgical edits, and sanity checks before advancing any pointer.
5. **5-Line Report Cap (Caveman-Aligned):**

```text
Range: <OLD>..<HEAD> | Mode: A1|A2
Status: Updated | Pointers synced (already documented) | No contractual change | Truth: Verified|Partial|Unverified
Changes: <affected sections or None>
Artifact: docs/project-document.md (v<X.Y.Z>)
Pointers: audited=<SHA|pending-commit> | contract=<SHA|unchanged>
```

## 4. Execution Scenarios

### Scenario A1 — Post-Commit Doc Sync (Explicit User Run)

1. Read `LAST = last_audited_commit` (`head -n 20 docs/project-document.md`). Run Guard 3.1. If `LAST == HEAD`, output 5-line report and exit.
2. Discover changes:
   ```bash
   git log <LAST>..HEAD --oneline
   git diff -M --name-status <LAST> HEAD -- . ':!docs/' ':!package-lock.json' ':!pnpm-lock.yaml' ':!yarn.lock' ':!bun.lockb' ':!*.lock' ':!.agents/md-files.lock.json' ':!*.svg' ':!*.snap'
   ```
3. Classify before diffing: drop definite non-contractual files (pure styles/tests); keep contractual, ambiguous, shared types/schemas/DTOs, and all `D`/`R*`/`C*` entries (query `graphify-out/graph.json` if present to trace consumers of deleted/moved contracts).
4. Inspect selected diffs raw (`RTK_DISABLED=1 git diff --no-ext-diff -M -U1 <LAST> HEAD -- <selected_files>`).
5. **No contractual change:** Advance only `last_audited_commit` to `git rev-parse HEAD` (leave `version`, `last_contract_commit`, `Changelog` untouched); output 5-line report.
6. **Contractual change:** Partial-read affected sections & latest `Changelog`:
   - _Not yet documented:_ update sections in place (keep `Proposed`; promote to `Implemented` only with evidence), append `Changelog`, bump `version`.
   - _Already accurately documented (e.g., via A2):_ do **not** double-bump `version` or duplicate `Changelog`; report `Pointers synced (already documented)`.
   - Advance `last_audited_commit` to `HEAD` and `last_contract_commit` to `git log -n 1 --format=%H <LAST>..HEAD -- <affected_contract_files>`.
7. Never run `mdpersia` without explicit user instruction.

### Scenario A2 — In-Task Doc Sync (Uncommitted Feature Work)

1. Inspect only the current task's contractual diff (`RTK_DISABLED=1 git diff --no-ext-diff -M -U1 -- <task_files>` + new task files).
2. Update affected sections in `docs/project-document.md`, bump `version`, append `Changelog` (keep `Proposed`; never run `mdpersia`).
3. **Leave `last_audited_commit` and `last_contract_commit` unchanged**; report `audited=pending-commit`.

## 5. Project-Local Rule Hooks (Do NOT Edit Managed `AGENTS.md`)

Keep managed `AGENTS.md` untouched (avoids `setup.sh update` conflicts and keeps kernel startup under 1,600 tokens). Place project-local scoped rules in the directory read by your IDE/agent (`md-files` preserves untracked `99-*` rules on `update` and `--uninstall`):

### A) Antigravity & Universal `.agents/` Agents (`.agents/rules/99-living-doc-sync.md`)

_(Also covers `.agent/rules/` via automatic `.agent -> .agents` compatibility symlink and agents following `AGENTS.md` Section 3.)_

```markdown
---
trigger: glob
globs: ['src/**/*', 'docs/**/*']
description: Project-specific Living Doc sync rule (delegates to docs/SYNC-PROTOCOL.md without modifying managed AGENTS.md).
---

# Project Living Doc Sync

- When a coding task introduces a **contractual/behavioral** change (API, shared schema/DTO/enum, validation, RBAC/workflow, contractual UI label/control/route, upload limits, or module boundary), follow **`docs/SYNC-PROTOCOL.md` Scenario A2** to update `docs/project-document.md` in place (`version` + `Changelog`; leave commit SHAs unchanged until post-commit Scenario A1).
- Skip doc updates for pure styling, formatting, lint fixes, tests, or internal-only refactors.
- **Never** run `mdpersia` unless the user explicitly asks.
```

### B) Grok Build & Cursor IDE (`.grok/rules/99-living-doc-sync.mdc` / `.cursor/rules/99-living-doc-sync.mdc`)

```markdown
---
description: Project-specific Living Doc sync rule (delegates to docs/SYNC-PROTOCOL.md without modifying managed AGENTS.md).
globs: src/**/*, docs/**/*
alwaysApply: false
---

# Project Living Doc Sync

- When a coding task introduces a **contractual/behavioral** change (API, shared schema/DTO/enum, validation, RBAC/workflow, contractual UI label/control/route, upload limits, or module boundary), follow **`docs/SYNC-PROTOCOL.md` Scenario A2** to update `docs/project-document.md` in place (`version` + `Changelog`; leave commit SHAs unchanged until post-commit Scenario A1).
- Skip doc updates for pure styling, formatting, lint fixes, tests, or internal-only refactors.
- **Never** run `mdpersia` unless the user explicitly asks.
```
