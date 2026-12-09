# Offline Web UI, Accessibility & UX Audit Checklist

## 1. Accessibility (WCAG 2.2 AA)
- Every interactive control uses semantic HTML (`<button>`, `<a href>`, `<input>`, `<select>`) rather than clickable `<div>`/`<span>`.
- Icon-only buttons declare an accessible name (`aria-label` or visually hidden text); decorative icons use `aria-hidden="true"`.
- Keyboard reachability: all interactive elements are reachable via `Tab`, dialogs/menus trap focus and close on `Escape`, and `:focus-visible` outlines are never removed without a high-contrast replacement.
- Color contrast meets `>= 4.5:1` for body text and `>= 3:1` for large text (`>= 18px` bold / `>= 24px`) and UI controls. Never rely on color alone to convey error/status.
- Headings follow a logical hierarchy (`h1` -> `h2` -> `h3`) without skipped levels; landmarks (`<main>`, `<nav>`, `<header>`) are present.

## 2. Forms & Interaction States
- Every input has a programmatic `<label htmlFor>` (placeholder is never a substitute for a label).
- Validation errors bind `aria-invalid="true"` and `aria-describedby` to an element with `role="alert"`.
- Submit controls show pending state and prevent double submission; destructive actions require confirmation.
- Every data view handles all 5 states: Loading (skeleton), Empty (actionable), Error (recoverable retry), Populated, and Disabled/Focus.

## 3. Typography, Layout & Responsiveness
- Readable line lengths (`45–75ch` for prose), clean line-height (`1.4–1.6`), and `tabular-nums` for aligned numeric columns/prices/timers.
- Zero horizontal overflow across mobile (`375px`), tablet (`768px`), and desktop (`1280px+`) viewports; minimum `44x44px` touch targets on touch devices.
- Images specify explicit dimensions or aspect ratio to prevent Cumulative Layout Shift (CLS); modal/drawer overlays lock background scroll cleanly.

## 4. Motion & Perceived Performance
- Keep micro-interaction transitions brisk (`150–250ms`) and animate compositor-friendly properties (`transform`, `opacity`).
- Respect `@media (prefers-reduced-motion: reduce)` for non-essential animations.
