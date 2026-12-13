---
name: flux-vuex
description: >-
  Unidirectional Flux/Redux-style state with Vuex 4 modules in apps/web. Use
  when adding or changing stores, actions, mutations, getters, cart/checkout
  UI state, or when the user mentions Flux, Redux, or Vuex.
---

# Flux + Vuex (apps/web)

This project uses **Vuex 4**, not Pinia and not Redux Toolkit. Redux/Flux concepts map as below.

## Mental model

```
View  →  dispatch(action)  →  use case (Result)  →  commit(mutation)  →  state  →  View
```

| Redux | Vuex here |
|-------|-----------|
| store | `createStore` + modules |
| action (async) | `actions` (call use cases) |
| reducer | `mutations` (pure state writes) |
| selector | `getters` / direct state reads |
| slice | namespaced module (`cart`, `products`, `checkout`) |

## Rules

1. **Mutations only write state.** No I/O, no toasts, no use cases inside mutations.
2. **Actions orchestrate.** Load deps, call use cases, branch on `Result`, commit, then UX side effects (toast, router).
3. **Use cases own business rules.** Actions stay thin wrappers (see `rop-neverthrow`, `hexagonal-modules`).
4. **One module per bounded context.** Do not dump checkout fields into `cart`.
5. Prefer **namespaced modules** and stable mutation/action names.

## Suggested module shapes

### `cart`

- `cart: Cart`
- `isOpen: boolean`
- Actions: add/remove/update/clear/sync stock, open/close bag

### `products`

- `items`, `current`, loading/error flags as needed
- Actions: fetch list / by uid via product use cases

### `checkout` (when implementing payment UI)

```
step: 'idle' | 'form' | 'summary' | 'processing' | 'result'
isModalOpen: boolean
draft: { delivery, card }
result: { status, transactionNumber, message } | null
```

Event → state mapping should follow `docs/checkout-flow.md`.

## Action pattern

```ts
async addProduct({ commit, rootState }, payload) {
  const result = addProductToCart.execute(...)
  if (result.isErr()) {
    toast.error(result.error.message)
    return
  }
  commit('SET_CART', result.value.cart)
  toast.success(...)
}
```

## Anti-patterns

- Committing from components (`store.commit` for business outcomes) instead of dispatching actions
- Duplicating Redux Toolkit patterns (`createSlice`) — stick to Vuex modules
- Storing full PAN/CVV long-term in Vuex without masking / clearing CVV after pay
- Mixing remote payment status into `cart` state

## Checklist

- [ ] New state lives in the right module
- [ ] Mutation is pure
- [ ] Action handles `Result` and UX
- [ ] Components only `dispatch` / read state
