---
name: react-ui-architecture
description: UI-library-neutral React component architecture covering single-system discipline, semantic design tokens, React 19 native ref primitives, compound composition, and WCAG AA accessibility (use --with-antd for Ant Design v6/v5).
---

# React UI Architecture & Design Systems

> **Production-First & Single-System Rule:** Inspect `package.json` first. On **Brownfield** repos, preserve and extend the existing UI library (Ant Design, MUI, Chakra, Mantine, CSS Modules, or Tailwind + Radix/shadcn). On **Greenfield** projects, commit to **one exclusive production UI system** from Day 1—never mix competing UI kits in the same repository. *(For Ant Design v6/v5 projects, install the opt-in `--with-antd` add-on to load `antd-react-expert`.)*

## 1. Design Tokens & Component Boundaries
- Keep domain-agnostic UI primitives/wrappers (`src/shared/components/`) strictly separate from domain-coupled feature components (`src/features/<name>/components/`).
- Drive colors, spacing, radii, and typography through **semantic theme tokens / CSS custom properties** (`surface`, `foreground`, `border`, `danger`) rather than scattered raw hex literals.
- Accept native element props cleanly: on **React 19+**, accept `ref` directly as a normal prop via `ComponentProps<'button'>` (do NOT wrap in `forwardRef`); use `forwardRef` only when `package.json` targets React 18 or earlier.

## 2. Composition, Responsiveness & Accessibility
- Follow `.agents/skills/composition-patterns/SKILL.md` for compound components and avoiding boolean prop explosion.
- Rely on accessible primitives (from the project's chosen UI kit or headless library) for dialogs, popovers, dropdowns, tabs, and comboboxes rather than hand-rolling focus traps and ARIA keyboard handlers.
- Verify keyboard navigation (`Tab`, `Enter`, `Escape`, arrow keys), visible `:focus-visible` indicators, WCAG AA contrast (`>= 4.5:1`), CSS logical properties for RTL/LTR readiness, and zero horizontal overflow across responsive viewports (see `.agents/skills/web-design-guidelines-offline/SKILL.md` for offline audits).

## 3. Custom Headless Design System Pattern (Tailwind + Radix/shadcn + CVA)
When building a custom headless UI system without an enterprise component library (such as AntD, MUI, or Mantine):
- Build interactive primitives on accessible headless libraries (**Radix UI / React Aria / shadcn**), define variants declaratively with `class-variance-authority` (`cva`), and merge classes via `cn()` (`clsx` + `tailwind-merge`).
