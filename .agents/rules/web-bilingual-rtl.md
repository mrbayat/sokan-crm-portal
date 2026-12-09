---
trigger: glob
globs: ["src/**/*.{ts,tsx,js,jsx,html,scss,css}", "projects/**/*.{ts,html,scss,css}", "app/**/*.{ts,tsx,css}", "public/locales/**/*", "**/i18n/**/*", "docs/figma/**/*"]
description: Scoped Web bilingual/RTL logical-CSS, locale formatting, and Figma visual-diff standards (loads only on Web UI/i18n files).
---

# Web Bilingual, Persian/RTL & Pixel-Perfect Fidelity Rules (`v2.2.0`)

Applies across **Angular, Next.js, React, Vue, and Svelte** repositories during `AGENTS.md` Stages 2, 4, 5, and 7 so bilingual, calendar, RTL, and visual parity bugs are caught before `WRE-4`.

---

## 1. BILINGUAL & LOCALE-COUPLED REGIONAL CONTRACT (NON-NEGOTIABLE)

When the web app supports multiple locales (e.g., `fa-IR` + `en-US`), localization is a **regional behavioral contract**, never just JSON text translation:

1. **Official i18n Catalogs Only (Zero Hardcoded UI Strings):**
   - Maintain 100% key and placeholder parity across locale files (e.g., `fa.json` / `en.json`).
   - Synchronize `<html lang="fa" dir="rtl">` (`fa-IR`) and `<html lang="en" dir="ltr">` (`en-US`) immediately on locale change—never hardcode `dir="rtl"` globally if the app is bilingual.
   - **Zero Human Text in Domain/Services/Validators:** Validation logic, state stores, and API error mappers return typed **Error Keys / Codes** ONLY—never raw Persian or English strings. UI renders translated messages via the active i18n pipe/hook.
2. **Single-Source Calendar & Regional Formatter (`AppCalendarAdapter`):**
   - Store and exchange dates neutrally (UTC ISO-8601 / Epoch ms matching API schema—never formatted Jalali strings unless explicitly required by a documented API contract).
   - **Forbidden:** Direct `new Date().toLocaleDateString()` or hardcoded Gregorian date pickers in components.
   - Route every date display, week-start day, and DatePicker widget through `AppCalendarAdapter` bound to active locale:
     - `fa-IR` -> **Jalali (Shamsi)** calendar, Jalali DatePicker, Saturday week-start, Jalali leap years.
     - `en-US` -> **Gregorian** calendar, Gregorian DatePicker, Reference-matched week-start.
3. **Live Language Switch Without State Loss:**
   - Switching language mid-page must immediately re-render labels, table headers, navigation menus, dates, digits, layout direction, and active validation errors without page reload or form-state loss. Never cache translated labels inside store state.
4. **Mandatory Frozen Bilingual Scenarios (`SCN-XX` in Stage 2):**
   Every UI/Form/Date Story MUST include:
   - `SCN-L10N-FA`: Full flow in `fa-IR` (`dir="rtl"`, Jalali calendar/picker, Persian digits/punctuation per reference, zero English leakage, zero horizontal overflow).
   - `SCN-L10N-EN`: Full flow in `en-US` (`dir="ltr"`, Gregorian calendar/picker, Latin digits, zero Persian leakage, zero horizontal overflow).
   - `SCN-L10N-SWITCH`: Live locale switch mid-route verifying immediate re-render of direction, dates, labels, and errors without losing form state.

---

## 2. LOGICAL CSS / TAILWIND, BIDI & DIRECTIONAL ICONS

- **Logical CSS & Tailwind Only:** Use CSS logical properties (`margin-inline-start`, `padding-inline-end`, `inset-inline-start`, `border-inline-start`, `text-align: start/end`) and Tailwind logical utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`).
  - **Forbidden:** Physical `margin-left/right`, `padding-left/right`, `ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right` unless explicitly physical AND annotated `physical-layout-justified`.
- **Bidi & LTR Inputs:** Phone numbers, OTP boxes, card numbers, emails, URLs, and passwords MUST set `dir="ltr"` while preserving Reference label/placeholder alignment. Use `unicode-bidi: isolate` or LRM/RLM where mixed Latin/digits appear inside Persian sentences.
- **Selective Icon Mirroring:** Mirror ONLY directional icons (back/forward arrows, chevrons, breadcrumb dividers, carousel/pagination arrows) under `[dir="rtl"]` (`rtl:scale-x-[-1]` or `.rtl-mirror`). NEVER mirror logos, checkmarks, play buttons, clocks, phone/search icons, charts, or brand marks.

---

## 3. PERSIAN TYPOGRAPHY, LOCAL FONTS & STRING FIDELITY

- **Zero `letter-spacing` on Persian Text:** Keep `letter-spacing: 0` / `normal` (`tracking-normal`) for all Persian styles; non-zero `letter-spacing` breaks cursive letter joining. Apply non-zero spacing ONLY to Latin-only styles annotated `latin-only-style`.
- **Local Self-Hosted Fonts (`woff2`):** Bundle verified/approved `.woff2` font weights locally (from `public/fonts/` with `@font-face` and `font-display: swap`)—never depend on external CDN fonts during visual tests so screenshots are deterministic and offline-safe. Wait for `document.fonts.ready` before every visual capture.
- **Line-Height Calibration:** Because Persian fonts have larger ascent/descent, calibrate `line-height` per typography token (`design-tokens.json`) to align vertical baselines rather than adding magic margins.
- **ZWNJ & Character Integrity:** Preserve exact ZWNJ (`U+200C`), canonical target-script letters (`U+06CC`/`U+06A9`), and element-by-element digit/currency formatting (`U+066C`/`,` and `U+066B`/`.`) matching Reference captures. Keep mock/fixed dates strictly inside E2E/test fixtures—never in production UI components.

---

## 4. STAGE 5 PIXEL-PERFECT MULTI-VIEWPORT CONVERGENCE LOOP (MANDATORY PER ROUTE)

Never wait until read-only Phase `WRE-4` to discover layout or visual mismatches. Inside **Stage 5** for every implemented route:

1. **Automated Bilingual & Logical-CSS Gate:**
   ```bash
   python3 scripts/check_web_l10n_integrity.py --project-root . --i18n-dir <locale_json_dir> --src-dir <src_dir> --require-bilingual
   ```
   Fix all blockers (`exit code 0` required).
2. **Deterministic Multi-Viewport + Bilingual Capture (Playwright):**
   - Capture Target route across **Desktop (`1440x900`)**, **Tablet (`768x1024`)**, and **Mobile (`390x844`)** in **both `fa-IR` and `en-US`**, waiting for `networkidle` + `document.fonts.ready`, with `animations: 'disabled'`, identical synthetic dataset, and asserting `horizontalOverflowPx === 0`.
   - Run `@axe-core/playwright` (`0` new Critical/Serious violations).
3. **Masked Pixel Diff & 50/50 Overlay (`scripts/web_visual_diff.mjs`):**
   ```bash
   node scripts/web_visual_diff.mjs \
     --ref web-re-output/evidence/screenshots/reference/RTE-XXX/desktop-1440/STATE-001/screenshot.png \
     --target web-re-output/evidence/screenshots/target/RTE-XXX/desktop-1440/STATE-001/screenshot.png \
     --out web-re-output/evidence/visual-diffs/RTE-XXX-stage5-diff.png \
     --overlay-out web-re-output/evidence/visual-diffs/RTE-XXX-stage5-overlay.png \
     --align-height crop-min \
     --max-diff-pct 1.5
   ```
4. **Iterative Visual Inspection & Auto-Fix (Up to 5 Cycles):**
   - Inspect Reference PNG, Target PNG, Diff PNG, and 50/50 Overlay PNG.
   - Review non-text layout/colors/radii/borders/shadows (`< 1.0%` mismatch) separately from font anti-aliasing; tune `line-height` and token spacing rather than magic offsets.
   - Iterate up to **5 times** until `web_visual_diff.mjs` returns `PASS` (`pixel_diff_pct <= 1.5%`) and `horizontalOverflowPx === 0` across viewports/locales. If still failing after 5 iterations, STOP honestly (`Truth: Partial` / `Failed`) and show the Overlay + metrics to the user—NEVER claim `Verified`.
