---
name: hexagonal-modules
description: >-
  Hexagonal (ports and adapters) module layout for apps/web and apps/api. Use
  when creating modules, use cases, ports, adapters, Nest providers, Vuex
  wiring, or when the user mentions hexagonal, clean architecture, or layered
  modules.
---

# Hexagonal modules (web + API)

Dependencies point **inward**: domain ← application ← adapters / presentation.

## Shared layer map

| Layer | Contains | Depends on |
|-------|----------|------------|
| `domain/` | Entities, value objects, domain services, error types | Nothing outside domain |
| `application/` | Use cases, commands, ports (interfaces) | Domain only |
| `infrastructure/` | Adapters (Prisma, HTTP, localStorage, payment gateways) | Application ports + domain |
| `presentation/` | Controllers/DTOs (API) or Vue pages/components (web) | Application (via wiring) |

## apps/api (Nest)

Typical product module:

```
modules/products/
  domain/entities|errors|services/
  application/
    commands/
    ports/persistence/
    use-cases/
    helpers/
  infrastructure/adapters/persistence/
  presentation/http|dtos|mappers/
  product.module.ts
```

### Nest wiring rules

1. Port = abstract class (or interface) + injection token (`PRODUCT_REPOSITORY_PORT`).
2. Adapter implements the port; module binds token → adapter.
3. Use cases are `@Injectable()`, inject ports only — never Prisma/HTTP clients directly.
4. Controllers: validate DTO → map to command → execute use case → unwrap `Result` → HTTP.
5. Keep ESM imports with `.js` extensions as in this API.

### Checklist (API feature)

- [ ] Domain errors + entity/rules without Nest imports
- [ ] Port under `application/ports/...`
- [ ] Use case returns `Result` / `ResultAsync`
- [ ] Adapter under `infrastructure/adapters/...`
- [ ] Provider binding in `*.module.ts`
- [ ] Error mapper at presentation edge

## apps/web (Vue)

Typical cart/products module:

```
modules/cart/
  domain/
  application/ports|use-cases/
  infrastructure/   # repositories implementing ports
  presentation/     # Vue components
  store.ts          # Vuex module (driver / composition root for UI)
  usecases.ts       # factories wiring ports → use cases
```

### Vue wiring rules

1. SFCs live in `presentation/` and talk to Vuex, not to repositories.
2. Vuex actions call use cases from `usecases.ts`.
3. Repositories implement application ports (memory, API client, storage).
4. Do not import Prisma or Nest types into the web app.

### Checklist (web feature)

- [ ] Domain pure (no Vue / Vuex imports)
- [ ] Port + use case + adapter
- [ ] Store action unwraps `Result` for UX
- [ ] Components stay in `presentation/`

## Cross-cutting

- New bounded context = new module folder (e.g. `checkout`, `transactions`, `customers`).
- Shared kernels only in `modules/common` (API) or `shared/` (web) when truly generic.
- Payment gateways are **infrastructure adapters** behind a port (see `payment-practices`).

## Anti-patterns

- Controllers or Vue SFCs containing business rules
- Use cases importing PrismaClient, Axios, or Vue
- Ports living under `infrastructure/`
- Circular imports between modules’ domain layers
