---
name: antd-react-expert
description: Production Ant Design v6/v5 + controlled Tailwind CSS v4 architecture for React 19 and Next.js covering StyleProvider CSS Cascade Layers, ThemeTokenBridge (@theme inline), Dark/Light/System Zero-FOUC theming, PWA theme-color sync, App.useApp(), Grid.useBreakpoint() responsive RTL/LTR logical layouts, pragmatic wrappers, and AntD-first Form + Zod strategy.
---

# Ant Design Enterprise Expert (`--with-antd`)

Use this skill for UI architecture, theming, layouts, tables, modals, and forms in Ant Design projects. Always inspect `package.json` first to verify whether the repository uses **Ant Design v6** or **v5** and whether **Tailwind CSS v4** is enabled.

## 1. Version Pinning, Component Ownership & Controlled Tailwind v4 Coexistence
- **Ant Design v6 (Recommended for Greenfield React 19):**
  - Install pinned majors: `npm install antd@^6 @ant-design/icons@^6` (native React 19 support; no patch package required; use `variant="outlined"` instead of removed `bordered` on `Card`).
- **Ant Design v5 on React 19:**
  - Install pinned majors + official patch: `npm install antd@^5 @ant-design/icons@^5 @ant-design/v5-patch-for-react-19`.
  - Import `'@ant-design/v5-patch-for-react-19';` at the top of `src/main.tsx` before mounting React.
- **Strict Component Ownership:** Keep Ant Design as the exclusive interactive UI component system—never mix competing component libraries (shadcn/ui, Radix UI, MUI, Mantine, Chakra).
- **Controlled Tailwind CSS v4 Coexistence:** When Tailwind CSS v4 (`tailwindcss` + `@tailwindcss/vite`) is adopted alongside Ant Design 6:
  - **Tailwind owns:** Layout (`flex`, `grid`, `gap-*`, `p-*`, `m-*`), Responsive Design, and custom non-panel pages (landing, onboarding, marketing/public views).
  - **AntD owns:** All interactive components (`Table`, `Form`, `Modal`, `Drawer`, `Select`, `DatePicker`, `Dropdown`, `Card`, `Notification`) and Design Tokens.
  - **CSS Cascade Layers (Mandatory):** Declare `@layer theme, base, antd, components, utilities;` before `@import "tailwindcss";` in `src/app/styles/index.css` and wrap the root in `<StyleProvider layer>` from `@ant-design/cssinjs`. Never use `!important` (or Tailwind v4 `!` suffix) or deep `.ant-*` overrides; use AntD v6 Semantic `classNames`/`styles` API for targeted styling.

## 2. Single-Source ThemeTokenBridge, Hardened Dark/Light/System & App Context
- Configure one root `<StyleProvider layer>` -> `<ConfigProvider theme={{ algorithm, cssVar: true, token, components }} direction={isRtl ? 'rtl' : 'ltr'} locale={locale}>` -> `<App>` under `src/app/providers/`, switching cleanly between `theme.defaultAlgorithm` and `theme.darkAlgorithm`.
- Always consume `const { message, notification, modal } = App.useApp()` inside components so overlays inherit theme tokens, dark mode, and RTL direction cleanly.
- **Single Source of Truth (`ThemeTokenBridge` + `@theme inline`):** Because Ant Design v6 scopes `--ant-*` variables inside component hash classes rather than `:root`, mount a lightweight `ThemeTokenBridge` component under `<AntdApp>` that reads `const { token } = theme.useToken()` and syncs semantic `--app-*` CSS variables (`--app-brand`, `--app-bg-layout`, `--app-bg-surface`, `--app-bg-elevated`, `--app-text-primary`, `--app-text-secondary`, `--app-border-base`, `--app-success`, `--app-warning`, `--app-danger`, `--app-font-sans`) onto `document.documentElement.style`. Map Tailwind utilities via `@theme inline` strictly to `var(--app-*)`.
- **Zero Hardcoded Surfaces:** Never hardcode light/dark colors in Tailwind (`bg-white`, `text-gray-900`) or AntD component overrides (e.g., `Table.headerBg: '#F8FAFC'`). Always use semantic tokens (`bg-bg-surface`, `text-text-primary`, `border-border-base`) so Light and Dark themes stay unified with WCAG AA contrast (`>= 4.5:1`).
- **3-State Theme (`light | dark | system`):** Drive `themeMode` and `language` from a dedicated client UI store (`useUiStore` with `partialize` whitelist in `localStorage`) paired with a live `window.matchMedia('(prefers-color-scheme: dark)')` listener in `system` mode.
- **Zero-FOUC Boot Script (`index.html`):** Include a tiny, allowlisted (`fa|en`, `light|dark|system`), `try/catch`-wrapped inline script in `index.html` before React mounts to immediately set `lang`, `dir`, `data-theme`, `style.colorScheme`, and initial `--app-bg-layout`—eliminating white flash or direction jump on Dark Mode/RTL reload.
- **PWA & Native Chrome Sync:** On every resolved theme change, update `document.documentElement.dataset.theme`, `document.documentElement.style.colorScheme = resolvedTheme`, and `<meta name="theme-color" content={token.colorBgContainer} />`.

## 3. Pragmatic Wrapper Policy
- **Do NOT Wrap Pass-Through Primitives:** Use `Button`, `Input`, `Select`, `DatePicker`, `Form`, `Drawer`, and `Card` directly from `antd` and customize defaults via `ConfigProvider.theme.components`. Thin wrappers hide compound APIs (`Input.Password`, `Input.Search`) and add maintenance debt.
- **Wrap Only App-Policy Components:** Build shared wrappers under `src/shared/components/` strictly for components with real cross-app policy: `DataTable` (default `scroll={{ x: 'max-content' }}`, standard pagination), `AppModal` (`centered`, `destroyOnHidden`), `PageContainer`, `FileUpload` (MinIO/progress integration), and `EmptyState`.

## 4. AntD-First Form Strategy Matrix (AntD Form + Zod)
**Core Policy:** Ant Design `Form` is the default form engine for Ant Design projects. React Hook Form must **NOT** be introduced globally (wrapping controlled AntD inputs in RHF `<Controller>` adds maintenance complexity and erodes RHF's uncontrolled advantage). Use `RHF + Zod` strictly form-scoped where justified.

Load `references/antd-forms-zod.md` for the reusable Zod adapter and RFC 9457 error mapper. Follow this exact matrix alongside `.agents/skills/react-forms-validation/SKILL.md`:

| Form Scenario | Recommended Solution | Notes |
| :--- | :--- | :--- |
| **Standard CRUD** | AntD `Form` + typed rules | Native layout, incremental field updates, zero wrapper bloat |
| **Complex / Shared Boundary Validation** | AntD `Form` + explicit **Zod** adapter | Zod is the single source of truth; validate & parse on submit |
| **Standard Dynamic Field Arrays** | AntD `Form.List` | Native dynamic list management keyed by `field.key` |
| **Multi-Step Wizards** | AntD `Form` with shared `FormInstance` | Preserves state across steps without a second form engine |
| **Custom Tailwind Forms (Non-Panel Pages) / Deeply Nested Arrays / Perf Bottleneck** | **React Hook Form + Zod** (form-scoped) | Opt-in per custom/complex form only; never replace AntD Form globally |
| **Brownfield repo** | Preserve existing form library | Never migrate existing forms unless explicitly requested |

- **Single Source of Validation Truth:** Never duplicate the same rule in both AntD `rules` and a Zod schema. Use AntD rules for trivial required/format checks, and let the **Zod schema** be the sole authoritative definition for complex or shared business validation.
- Subscribe to dependent fields with `Form.useWatch('field', form)` in leaf components rather than re-rendering the entire form.
- Key `Form.List` items strictly by `field.key`.
- Map backend **RFC 9457 Problem Details** (or normalized NestJS) field errors directly via `form.setFields(...)`.

## 5. Responsive, Bilingual/RTL Logical Utilities, PWA & 4-Way Matrix Verification
- Use `Grid.useBreakpoint()` + Tailwind responsive grids: collapsible `Layout.Sider` on desktop (`screens.lg`) and `Drawer` (`placement={isRtl ? 'right' : 'left'}`) on mobile/tablet.
- For data-heavy tables on mobile (`!screens.md`), render either a responsive `Card`/list view or `<Table scroll={{ x: 'max-content' }} />` with zero horizontal page overflow.
- On bilingual FA/EN projects (`--with-rtl`), sync `document.documentElement.dir` + `lang` with AntD `direction` and `faIR`/`enUS` locales (never hardcode `direction: rtl` in CSS). Use CSS logical properties and Tailwind Logical Utilities exclusively (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`, `border-s`, `border-e`, `rtl:-scale-x-100`; zero `ml-*`/`mr-*`/`pl-*`/`pr-*`/`left-*`/`right-*`), and respect mobile/PWA `env(safe-area-inset-bottom)`.
- For Persian/Jalali dates, keep all API payloads strictly **ISO-8601 UTC** and convert to Jalali solely in the UI date adapter/formatter.
- Verify UI polish across the full 4-state matrix: **`FA+Light`**, **`FA+Dark`**, **`EN+Light`**, and **`EN+Dark`**.
