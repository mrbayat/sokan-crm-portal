---
name: react-forms-validation
description: UI-agnostic production React form engineering covering schema-first Zod validation, native UI form-engine discipline, React Hook Form, RFC 9457 server error mapping, leaf-level watching, and accessible error states.
---

# React Forms & Validation Architecture

> **Production-First & Brownfield Discipline:** Inspect `package.json` first. On **Brownfield** repos already using Formik, TanStack Form, Yup, Valibot, or an existing UI form engine, preserve the installed stack. On **Greenfield** projects, never use ad-hoc hand-rolled `useState` form validation—use schema-first validation (**Zod**) paired cleanly with either the UI library's native form engine (e.g., Ant Design `Form` via `--with-antd`) or **React Hook Form + Zod**.

## 1. Form Strategy Matrix (Zero Duplicate Form Engines)
When a project uses a UI library with a built-in incremental form engine (such as **Ant Design `Form`**), that native engine is the default—do **NOT** introduce React Hook Form globally; reserve RHF + Zod strictly for forms whose extreme nesting or proven rendering characteristics justify it.

| Form Scenario | Recommended Solution | Notes |
| :--- | :--- | :--- |
| **Greenfield without a UI Form Engine** *(Tailwind/Radix/MUI/custom)* | **React Hook Form + Zod** (`zodResolver`) | Canonical production default |
| **UI Kit with Native Form Engine** *(e.g., Ant Design via `--with-antd`)* | Native UI `Form` + `Form.List` + explicit **Zod** adapter | Default for CRUD, standard dynamic arrays, and multi-step forms; avoid introducing a second global form engine |
| **Extreme Nested Arrays / Proven Perf Bottleneck** | **React Hook Form + Zod** (form-scoped) | Use selectively when justified by complexity or profiling |
| **Brownfield with existing form library** | Preserve existing library | Apply schema-first boundary & a11y rules without forced migration |

## 2. Schema-First & Single-Source Validation Discipline
- Define one canonical validation schema (**Zod** on greenfield) per complex/shared form or DTO and derive the TypeScript type directly (`z.infer<typeof schema>`)—never maintain drifting duplicate interfaces.
- **No Duplicate Rules:** Never define the same validation constraint independently in both UI rules and a Zod schema; keep trivial UI rules simple and delegate complex/shared rules exclusively to the Zod schema.
- Provide explicit `defaultValues` / `initialValues` for every field to prevent uncontrolled-to-controlled warnings.
- Coerce/parse numeric, date, and trimmed string inputs explicitly at the schema boundary instead of loose runtime casts.

## 3. Re-Render & Dynamic Field Hygiene
- Subscribe to field values at the narrowest leaf component (`useWatch({ control, name })` in RHF or `Form.useWatch` in native UI form engines)—never watch the entire form root on every keystroke.
- Key dynamic field arrays strictly by stable library-generated field IDs (`field.id` / `field.key`), never by array index.

## 4. Server Validation (RFC 9457), Dirty Guards & Accessibility
- Map backend **RFC 9457 Problem Details** field errors (`errors` / `invalidParams`) back to exact form fields and root errors to a form-level alert region.
- Bind `aria-invalid` and `aria-describedby` pointing to `<p role="alert">` error messages.
- Disable submit controls while submitting and guard unsaved changes when navigating away from dirty forms.
