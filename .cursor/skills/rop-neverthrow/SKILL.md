---
name: rop-neverthrow
description: >-
  Railway Oriented Programming with neverthrow Result/ResultAsync in apps/web
  and apps/api. Use when writing use cases, ports, adapters, domain errors, or
  chaining success/failure without thrown exceptions.
---

# ROP with neverthrow

Use **Railway Oriented Programming**: a function returns success or a typed error on the same track. Prefer `Result` / `ResultAsync` over throwing in domain and application layers.

## Imports

```ts
import { err, ok, okAsync, ResultAsync, type Result } from 'neverthrow'
```

## Domain errors

Define typed errors with stable codes and factories (existing style):

```ts
export const CartErrorCode = { OUT_OF_STOCK: 'CART_OUT_OF_STOCK', ... } as const
export type CartError = { code: CartErrorCode; message: string }
export const cartOutOfStock = (): CartError => ({ code: ..., message: ... })
```

Do not use free-form strings as the only error contract.

## Sync use cases (`Result`)

```ts
execute(...): Result<Success, DomainError> {
  if (invalid) return err(domainError())
  // mutate via port if needed
  return ok(value)
}
```

## Async / I/O (`ResultAsync`)

- Ports return `ResultAsync<T, E>`.
- Chain with `.andThen`, `.map`, `.mapErr`, `okAsync`.
- Wrap promises at the adapter edge:

```ts
ResultAsync.fromPromise(promise, (cause) => mapToDomainError(cause))
```

## Nest presentation boundary

At HTTP edge, unwrap once:

- Use case returns `Result`
- Controller / helper maps `err` → HTTP exception (`unwrapResult` + `map-*-error`)
- Do not leak `Result` into Nest filters as the primary API

## Chaining rules

| Need | Use |
|------|-----|
| Next step needs previous value | `andThen` |
| Transform success only | `map` |
| Transform error only | `mapErr` |
| Start from sync value async | `okAsync(value)` |

Short-circuit on first `err`; do not continue the happy path after failure.

## What may throw

| Layer | Throws? |
|-------|---------|
| Domain / application use cases | No — return `err` |
| Ports (signatures) | No — `Result` / `ResultAsync` |
| Adapters (DB/HTTP) | Catch and map into `ResultAsync` |
| Vuex actions / Nest controllers | May translate `Result` into UX / HTTP |

## Anti-patterns

- `try/catch` inside use cases for control flow that should be `Result`
- Returning `null` for business failures instead of `err`
- Swallowing errors then returning fake success
- Logging PAN/CVV inside error mappers

## Checklist

- [ ] Success and failure types are explicit
- [ ] Domain error factories used
- [ ] I/O goes through `ResultAsync`
- [ ] Presentation maps errors once at the edge
