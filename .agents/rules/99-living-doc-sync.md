---
trigger: glob
globs: ["src/**/*", "docs/**/*"]
description: Project-specific Living Doc sync rule (delegates to docs/SYNC-PROTOCOL.md without modifying managed AGENTS.md).
---

# Project Living Doc Sync (`sokan-front`)

- When a coding task introduces a **contractual/behavioral** change (API, shared schema/DTO/enum, validation, RBAC/workflow, contractual UI label/control/route, upload limits, or module boundary), follow **`docs/SYNC-PROTOCOL.md` Scenario A2** to update `docs/project-document.md` in place (`version` + `Changelog`; leave commit SHAs unchanged until post-commit Scenario A1).
- Skip doc updates for pure styling, formatting, lint fixes, tests, or internal-only refactors.
- When the user asks to update/add docs («به اسناد اضافه کن»، «اسنادم آپدیت کن»، etc.): update **Markdown only** (`.md`). Do **not** regenerate PDFs.
- **Never** run `mdpersia` / rebuild `.pdf` unless the user **explicitly** asks for PDF export or PDF update.
