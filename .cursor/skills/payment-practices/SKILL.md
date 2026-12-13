---
name: payment-practices
description: >-
  Payment and money-moving backend practices: atomicity, idempotency,
  resilience, retries, timeouts, and safe status transitions. Use when building
  checkout, transactions, payment gateway adapters, stock reservation, delivery
  creation, or any flow that charges a card or mutates funds/inventory.
---

# Payment practices

Apply these rules whenever code creates charges, captures funds, or finalizes orders after a payment provider response. Prefer domain/application design that stays correct under **duplicate requests**, **timeouts**, and **partial failures**.

## Core invariants

1. **Idempotent pay intents.** Clients send an idempotency key (header or body). Replaying the same key returns the same transaction outcome — never a second charge.
2. **Explicit state machine.** Transactions move through known statuses (`PENDING` → `APPROVED` | `DECLINED` | `ERROR`…). Forbid illegal jumps; make transitions code-reviewed and tested.
3. **Side effects follow approval.** Decrement stock and create delivery **only** after a definitive approved result (or after an explicit reservation model — pick one and document it). Declined/failed must not consume stock.
4. **Atomic persistence for local effects.** Stock decrement + delivery row + transaction status update belong in **one DB transaction**. Do not leave “approved in provider, declined in DB” without a recovery path.
5. **Provider calls are outside naive DB locks when needed.** Typical pattern:
   - Create local `PENDING` record (with idempotency key) in a short DB transaction
   - Call payment gateway
   - Finalize local state in a second transaction using the provider response
   - If finalize fails after provider success, enqueue reconciliation / retry finalize (never silently drop)

## Idempotency

| Requirement | Practice |
|-------------|----------|
| Key scope | Per payer intent (cart snapshot / amount / customer), not “random every click” |
| Storage | Persist key → transaction uid uniquely |
| Replay | Return existing transaction; do not re-call charge if already terminal |
| In-flight | If `PENDING` and a request is in flight, return conflict or the same pending resource — do not start a parallel charge |

Nest tip: prefer first-party idempotency support (`@nestjs/idempotency`) when wiring HTTP, or an equivalent unique constraint + application check.

## Atomicity & consistency

- **Local multi-row writes:** single DB transaction (`prisma.$transaction` or equivalent).
- **Local + external provider:** outbox or explicit reconciliation job for “provider said APPROVED, DB write failed.”
- Avoid long-running DB transactions that hold locks while awaiting HTTP to the payment gateway.

## Resilience

| Concern | Practice |
|---------|----------|
| Timeouts | Bound every gateway HTTP call; never hang a request forever |
| Retries | Retry only **safe/idempotent** provider operations; use exponential backoff + jitter |
| Non-retryable | Do not retry hard declines, invalid card data, or auth errors |
| Circuit / bulkhead | Isolate payment adapter failures so product catalog reads still work |
| Observability | Correlate `transactionUid`, idempotency key, and provider reference in logs (never PAN/CVV) |

## Retries (client and server)

- **Browser “Pay” button:** disable while `processing`; rely on idempotency key if the user double-submits.
- **Server → provider:** retry transient network/`5xx` only when the provider API is idempotent or you can safely query-by-reference before creating a new charge.
- **After unknown outcome (timeout):** reconcile by **fetching provider status** using a stored reference; do not assume decline or approve.

## Money & security hygiene

- Compute fees and totals on the **server**; treat client totals as display-only.
- Never log full PAN, CVV, or raw provider secrets.
- Persist at most masked PAN / brand / last4; clear CVV from memory/store after submit.
- Validate amounts and currency before calling the gateway; reject mismatches with the persisted PENDING total.

## Testing minimum

- [ ] Double submit with same idempotency key → one charge / one transaction
- [ ] Decline path → no stock change, no delivery
- [ ] Approve path → stock + delivery + status in one consistent commit
- [ ] Provider timeout then later APPROVED → reconciliation reaches APPROVED without double charge
- [ ] Illegal status transition rejected

## Anti-patterns

- Charging in the controller with no PENDING record
- Decrementing stock before provider confirmation without a reservation model
- Blind retries that create duplicate charges
- Using client-only “debounce” as the sole idempotency strategy
- Storing CVV or full card number in DB / logs / analytics
