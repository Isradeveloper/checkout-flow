---
name: vue-composition
description: >-
  Vue 3 SFC patterns for this monorepo (script setup, TypeScript, router,
  presentation components). Use when creating or editing .vue files, pages,
  layouts, or frontend UI wiring in apps/web.
---

# Vue Composition (apps/web)

## Stack assumptions

- Vue 3 + `<script setup lang="ts">`
- Vue Router for pages
- Vuex for global state (see `flux-vuex`)
- Domain logic lives outside SFCs (see `hexagonal-modules`, `rop-neverthrow`)

## File roles

| Kind | Location | Responsibility |
|------|----------|----------------|
| Page | `modules/*/presentation/pages/` | Route entry; wire store + child UI |
| Feature component | `modules/*/presentation/components/` | Feature UI only |
| Shared UI | `shared/presentation/components/` | Reusable, domain-agnostic |
| Layout | `app/layouts/` | Shell (nav, backdrop, outlets) |

## SFC rules

1. Prefer `<script setup lang="ts">` over Options API.
2. Keep SFCs thin: bind state, dispatch actions, render. No business rules, stock math, fee math, or card validation inside `.vue`.
3. Call Vuex via `useStore()`; do not import use cases into templates/components unless the store action already wraps them.
4. Use typed props/emits. Prefer explicit prop types over runtime-only validators when TS covers it.
5. Side effects (toasts, navigation) belong in the action/result handler path, not deep in domain entities.

## Template habits

- One clear primary action per surface.
- Prefer derived display values from store getters or simple computed getters; avoid duplicating cart/product math.
- Do not fetch HTTP from components; go through infrastructure ports invoked by use cases / store actions.

## Checklist for a new page or component

- [ ] Belongs under the correct module `presentation/` folder
- [ ] No direct `axios` / repository imports in the SFC
- [ ] Errors shown via existing UX (toast / inline), mapped from domain error codes
- [ ] Works with existing layout/backdrop patterns (`AppLayout`, cart back layer)

## Anti-patterns

- Putting `Cart` / fee / payment rules in a `.vue` file
- Local component state that duplicates Vuex module state
- Opening payment or checkout flows without updating `checkout` store step (when that module exists)
