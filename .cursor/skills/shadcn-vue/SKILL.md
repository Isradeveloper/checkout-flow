---
name: shadcn-vue
description: >-
  Add and compose shadcn-vue UI primitives with Tailwind CSS 4 in apps/web. Use
  when installing shadcn-vue, generating components, building forms/dialogs, or
  styling checkout/cart UI with the design system.
---

# shadcn-vue (apps/web)

Tailwind CSS 4 is already in the web app. Prefer **shadcn-vue** primitives over one-off styled HTML when building interactive UI (dialogs, inputs, buttons, forms).

## When to use

- Modal shells (delivery + card form)
- Form controls with consistent focus/disabled/error states
- Buttons, labels, selects that should match a shared system

Do **not** replace the existing Material Backdrop / cart back-layer architecture with a random card grid. Compose shadcn inside the established layout.

## Setup (first time)

1. Initialize shadcn-vue for Vite + Vue 3 + Tailwind in `apps/web` using the official CLI for the installed Tailwind major.
2. Keep generated primitives under something like `src/shared/presentation/components/ui/` (or the CLI default if already configured — do not invent a second UI root).
3. Commit the CLI config (`components.json`) and generated primitives used by the app.

If shadcn is not installed yet, set it up before hand-rolling equivalent Dialog/Input primitives.

## Authoring rules

1. **Compose, don’t fork.** Add variants via props/`class` (e.g. `cn()`) instead of copying a primitive into a one-off file.
2. **Feature wrappers** live in module `presentation/components/`; they import from `ui/`.
3. **Accessibility:** use Dialog/Form primitives’ built-in focus trap, labels, and keyboard dismiss (Escape) behavior.
4. **Errors:** show field errors inline; keep copy mapped from validation/domain codes.
5. Prefer semantic tokens / CSS variables from the shadcn theme over hard-coded one-off colors for interactive controls.

## Checkout-oriented composition

| Surface | Suggested primitives |
|---------|----------------------|
| Pay modal | `Dialog`, `DialogContent`, `DialogHeader`, `DialogFooter` |
| Delivery / card fields | `Input`, `Label`, `Button` |
| Destructive / secondary actions | `Button` variants |

Wire open/close state from Vuex `checkout` (see `flux-vuex`), not from a disconnected local-only flag if the flow spans backdrop + modal.

## Anti-patterns

- Installing React `shadcn/ui` packages into this Vue app
- Nesting multiple conflicting modal systems
- Putting business validation inside UI primitive files
- Restyling every screen with cards when the layout already uses full-bleed backdrop layers

## Checklist

- [ ] Primitive exists under the shared `ui` path (generate if missing)
- [ ] Feature component owns domain-specific labels/validation display
- [ ] Focus and Escape behavior verified for modals
- [ ] Tailwind classes do not fight existing layout shells
