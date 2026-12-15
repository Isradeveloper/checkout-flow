# Checkout Flow — Catalog, Checkout & Card Payment

![Node](https://img.shields.io/badge/Node-%3E%3D%2026-339933?logo=node.js&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-12.29.0-F69220?logo=pnpm&logoColor=white)
![Vue](https://img.shields.io/badge/Vue-3.5-42b883?logo=vue.js&logoColor=white)
![Vuex](https://img.shields.io/badge/Vuex-4.1-42b883)
![NestJS](https://img.shields.io/badge/NestJS-12%20%2F%20Express-E0234E?logo=nestjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Aurora%20Serverless%20v2-336791?logo=postgresql&logoColor=white)
![AWS](https://img.shields.io/badge/AWS-ECS%20Fargate%20%C2%B7%20CloudFront%20%C2%B7%20S3-FF9900?logo=amazonwebservices&logoColor=white)
![Terraform](https://img.shields.io/badge/Terraform-%3E%3D%201.5-7B42BC?logo=terraform&logoColor=white)
![Tests](https://img.shields.io/badge/Tests-817%20passing-brightgreen)
![Coverage](https://img.shields.io/badge/Coverage-API%2098.20%25%20%C2%B7%20Web%2088.36%25-brightgreen)

Full-stack e-commerce monorepo featuring a **Vue 3 + Vuex 4** SPA (catalog, cart, and a 5-step checkout wizard) and a **NestJS + PostgreSQL** API. Both applications are engineered using **Hexagonal Architecture (Ports & Adapters)** and **Railway Oriented Programming (ROP)** via `neverthrow`. 

Payments are decoupled behind a `PaymentGatewayPort` with two interchangeable adapters: a deterministic **stub adapter** for local development/testing and a **sandbox gateway** proxied same-origin through **AWS CloudFront** (`/external-gateway-api/`*).

| Resource                | Endpoint / Reference                                                                     |
| :---------------------- | :--------------------------------------------------------------------------------------- |
| 🌐 **Live Application** | `https://d1byyzvcrtkfci.cloudfront.net`                                                  |
| 📦 **Repository**       | [github.com/Isradeveloper/checkout-flow](https://github.com/Isradeveloper/checkout-flow) |
| 🩺 **API Health Check** | `https://d1byyzvcrtkfci.cloudfront.net/api/health`                                       |
| 📚 **Swagger UI**       | `https://d1byyzvcrtkfci.cloudfront.net/api/docs`                                         |

> **Sandbox Environment:** All payment flows execute against the gateway's test environment—no real money is processed. Public keys are injected at build time, while private credentials reside strictly in **AWS Secrets Manager** (see [§7](#7-environment-variables) and [§10](#10-aws-infrastructure-terraform)).

---

## Table of Contents

- [1. Checkout Business Flow (5 Steps)](#1-checkout-business-flow-5-steps)
- [2. Quick Start (Local Development)](#2-quick-start-local-development)
- [3. Monorepo Structure](#3-monorepo-structure)
- [4. Hexagonal Architecture & ROP](#4-hexagonal-architecture--rop)
- [5. Data Model & Integrity](#5-data-model--integrity)
- [6. REST API & Swagger](#6-rest-api--swagger)
- [7. Environment Variables](#7-environment-variables)
- [8. Backend (NestJS)](#8-backend-nestjs)
- [9. Frontend (Vue 3 + Vuex 4)](#9-frontend-vue-3--vuex-4)
- [10. AWS Infrastructure (Terraform)](#10-aws-infrastructure-terraform)
- [11. CI/CD (GitHub Actions + OIDC)](#11-cicd-github-actions--oidc)
- [12. Testing & Coverage](#12-testing--coverage)
- [13. Security Posture](#13-security-posture)
- [14. Docker](#14-docker)
- [15. Troubleshooting](#15-troubleshooting)
- [16. Key Architectural Decisions](#16-key-architectural-decisions)

---

## 1. Checkout Business Flow (5 Steps)

```text
1. Catalog             2. Checkout Form       3. Order Summary      4. Processing         5. Result & Return
   / (StorePage)    ──▶   Modal: Delivery   ──▶  Backdrop:         ──▶  Idempotent order  ──▶  Outcome modal
   Paginated grid,        + Card details         Subtotal               + Stock lock           + Clear cart
   stock & pricing        (Browser JWE)          + Base & Delivery      + Gateway charge       + Redirect to /
```

1. **Catalog & Cart:** `StorePage` displays paginated products with real-time stock and pricing; `ProductDetailPage` (`/products/:uid`) provides an image carousel and detailed specs. Cart state is managed in the `cart` Vuex module.
2. **Delivery & Card Tokenization:** Clicking *Pay with credit card* launches `CheckoutPaymentModal`.
   - *Step 1:* Delivery details (full name, email, phone, ID document, address, city).
   - *Step 2:* Card details with real-time brand detection and Luhn validation (`@checkout-flow/validation`). Upon continuing, **the card is encrypted and tokenized directly in the browser**—raw PAN and CVV never touch our API.
3. **Order Summary:** A backdrop displays the cost breakdown (`subtotal + baseFee [5,000 COP] + deliveryFee [8,000 COP] = total` via `@checkout-flow/catalog`) alongside mandatory personal-data authorization.
4. **Atomic Reservation & Charge:** The `requestPay` Vuex action dispatches `POST /orders` with an `Idempotency-Key` header (creating a `PENDING` order, `Payment`, and `Transaction` while **reserving stock**), followed by `POST /transactions/:uid/pay`. The API charges the payment port, updates the status to `APPROVED` or `DECLINED`, and either **commits** (decrements stock) or **releases** the reservation alongside creating the `Delivery` record in a single database transaction.
5. **Result & Store Reset:** A confirmation modal displays the transaction outcome. On approval, the cart and checkout draft are cleared, the catalog refreshes with updated stock, and the user returns to `/`.

### Key Resilience Mechanisms

- **Refresh Resilience:** Checkout progress is persisted in `sessionStorage` (`forma-checkout-draft`) containing delivery fields, active step, `holderName`, `expiry`, **last 4 digits**, brand, and installments—**never** the full card number or CVV. Card tokens and idempotency keys remain strictly in memory (Vuex state).
- **Lazy Reservation Expiry:** `PENDING` orders hold inventory for **30 minutes** (`PENDING_RESERVATION_TTL_MS`). Expired reservations are lazily released when listing products or creating new orders (eliminating background cron overhead), generating a compensating `VOIDED` transaction.

---

## 2. Quick Start (Local Development)

### Prerequisites

| Tool | Version | Notes |
| :--- | :--- | :--- |
| **Node.js** | `>= 26` | Standardized across `engines`, `node:26-alpine` Dockerfiles, and CI workflows |
| **pnpm** | `12.29.0` | Enable via Corepack (`corepack enable`); or install globally with `npm install -g pnpm@12.29.0` if Corepack is unavailable on your Node build |
| **Docker** | `24+` | Required for the local PostgreSQL container |
| **Terraform** | `>= 1.5` | Optional — required only for AWS provisioning ([§10](#10-aws-infrastructure-terraform)) |
| **AWS CLI v2** | Latest | Optional — required only for AWS provisioning ([§10](#10-aws-infrastructure-terraform)) |

### 2.1 Run the Full Stack Locally

```bash
# 1. Clone the repository and install workspace dependencies
#    (pnpm: `corepack enable`, or `npm install -g pnpm@12.29.0` — see Prerequisites)
git clone https://github.com/Isradeveloper/checkout-flow.git
cd checkout-flow
pnpm install

# 2. Configure API environment FIRST (defaults to DATABASE_URL + stub gateway).
#    Copy BEFORE starting Docker: docker compose reads these values, and Prisma
#    needs DATABASE_URL to reach the database. (.env.example already matches the
#    compose defaults: postgres/postgres @ localhost:5432/checkout-flow.)
cp apps/api/.env.example apps/api/.env

# 3. Start PostgreSQL (db service only) and wait until it accepts connections
docker compose up -d db
docker compose exec db pg_isready -U postgres -d checkout-flow

# 4. Generate Prisma client, run migrations, and seed 12 demo products
pnpm --filter api exec prisma generate --schema prisma/schema.prisma
pnpm --filter api exec prisma migrate deploy --config prisma7.config.ts
pnpm --filter api run db:seed

# 5. Start API (:3000) and Web (:5173) concurrently via Turbo
pnpm dev
```

> **No pre-build needed:** `prisma generate` writes the client to `apps/api/src/generated/prisma`, and every local entrypoint resolves `#prisma` to that source (the seed imports it directly; Vitest aliases it in `apps/api/vitest.config.ts`). `pnpm dev` compiles to `dist/` by itself via `nest start --watch`. The `dist/` resolution only applies to the production build (`pnpm build:api` / Docker image).

| Service | Local URL |
| :--- | :--- |
| **Frontend (Vite)** | http://localhost:5173 |
| **Backend API (NestJS)** | http://localhost:3000 |
| **Swagger UI** | http://localhost:3000/docs |
| **Health Check** | http://localhost:3000/health |

> **Zero-CORS Local Proxy:** Vite automatically proxies `/api` to `http://localhost:3000` (`apps/web/vite.config.ts`). Out of the box, the API runs in `stub` mode (see [§9.1](#91-stub-tokens-api-level-testing) for stub test tokens).

### 2.2 Common Workspace Commands

```bash
pnpm dev                 # Start API + Web in parallel (Turbo)
pnpm dev:api             # Start API in watch mode
pnpm dev:web             # Start Web dev server
pnpm build               # Build all apps and shared packages
pnpm build:web           # Production build of the Vue SPA
pnpm build:api           # Production build of the NestJS API
pnpm test                # Run all unit test suites (817 tests)
pnpm lint                # Run linters across the workspace
pnpm type-check          # Run TypeScript type checks
```

### 2.3 Testing Against the Real Sandbox Gateway (Optional)

To test browser-side JWE tokenization and live sandbox charges locally, configure both `.env` files:

```bash
cp apps/web/.env.example apps/web/.env
```

```dotenv
# apps/web/.env
VITE_EXTERNAL_GATEWAY_PUBLIC_KEY=<your-sandbox-public-key>
VITE_EXTERNAL_GATEWAY_BASE_URL=<your-gateway-sandbox-base-url>/v1
```

```dotenv
# apps/api/.env
PAYMENT_GATEWAY=external_gateway
EXTERNAL_GATEWAY_PRIVATE_KEY=<your-sandbox-private-key>
EXTERNAL_GATEWAY_INTEGRITY_SECRET=<your-sandbox-integrity-secret>
EXTERNAL_GATEWAY_EVENTS_SECRET=<your-sandbox-events-secret>
EXTERNAL_GATEWAY_BASE_URL=<your-gateway-sandbox-base-url>/v1
```

### Sandbox Test Cards

| Card Number | Brand | Expected Outcome |
| :--- | :--- | :--- |
| `4242 4242 4242 4242` | Visa | `APPROVED` |
| `4111 1111 1111 1111` | Visa | `DECLINED` |

---

## 3. Monorepo Structure

```text
checkout-flow/
├── apps/
│   ├── api/                  # NestJS 12 + Express + Prisma 7 (Hexagonal)
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   ├── migrations/   # 10 versioned SQL migrations
│   │   │   └── seed.ts       # 12 products + lookup tables
│   │   ├── prisma7.config.ts
│   │   ├── Dockerfile        # Multi-stage build (deps → build → runtime)
│   │   └── src/
│   │       ├── config/       # Joi env schema + fail-fast payment config
│   │       ├── prisma/       # PrismaService with @prisma/adapter-pg
│   │       └── modules/
│   │           ├── common/       # Shared HTTP filters, Result unwrapping
│   │           ├── products/     # Catalog CRUD & lazy stock release
│   │           ├── customers/    # Idempotent customer upsert
│   │           ├── orders/       # Pending order creation & stock reservation
│   │           └── payments/     # Payment execution (Stub / ExternalGateway adapters)
│   └── web/                  # Vue 3.5 + Vite 8 + Vuex 4 (Hexagonal by module)
│       ├── src/
│       │   ├── app/router/       # Routes: / and /products/:uid
│       │   ├── store/            # Namespaced Vuex store (products, cart, checkout)
│       │   ├── modules/
│       │   │   ├── products/     # Storefront & product detail views
│       │   │   ├── cart/         # Slide-over cart & stock sync
│       │   │   └── checkout/     # 5-step modal wizard, JWE tokenizer, summary
│       │   └── shared/           # shadcn-vue UI primitives, composables, utils
│       └── vite.config.ts        # Dev proxies for /api and /external-gateway-api
├── packages/
│   ├── catalog/              # Shared fees, domain statuses, providers, stub cards
│   └── validation/           # Card brand detection, Luhn check, phone validation
├── infrastructure/           # AWS Terraform IaC
│   ├── modules/
│   │   ├── spa-frontend/     # S3 + CloudFront (OAC, /api & /external-gateway-api proxies)
│   │   ├── api/              # Aurora Serverless v2 + ECS Fargate + ALB + ECR
│   │   └── github-deploy/    # Least-privilege OIDC IAM role for GitHub Actions
│   └── environments/dev/     # Environment composition, tfvars, outputs
├── .github/workflows/
│   ├── deploy-web.yml        # Test → Build → S3 Sync → CloudFront Invalidation
│   └── deploy-api.yml        # Test → Docker Build → ECR Push → ECS Rollout
├── docker-compose.yaml       # Local PostgreSQL + API services
├── turbo.json                # Monorepo task graph
└── pnpm-workspace.yaml
```

---

## 4. Hexagonal Architecture & ROP

Every business module in both `apps/api` and `apps/web` enforces strict **Ports & Adapters** boundaries. The domain layer has zero knowledge of HTTP, Vuex, or Prisma; application use cases depend exclusively on outbound ports (TypeScript interfaces), and infrastructure adapters implement those contracts.

### 4.1 Backend Layering (`apps/api/src/modules/<module>/`)

```text
presentation/                 ◀── Driving Adapters
  http/                         Controllers, exception filters, domain-to-HTTP error mappers
  dtos/                         Validated input/output DTOs (class-validator + Swagger)
  mappers/                      DTO ⇄ Command/Response mappers
        │
        ▼
application/                  ◀── Use Cases (Framework-agnostic orchestration)
  use-cases/                    CreatePendingOrderUseCase, PayTransactionUseCase, …
  commands/                     Immutable command objects
  ports/
    persistence/                ProductRepositoryPort, OrderRepositoryPort, …
    payment/                    PaymentGatewayPort (Outbound payment contract)
        │  depends only on interfaces
        ▼
domain/                       ◀── Pure Business Core (No NestJS, Prisma, or HTTP)
  entities/                     Product, Order, Transaction, Customer
  errors/                       Typed domain error unions (OrderError, PaymentError)
        ▲
        │  implements ports
infrastructure/               ◀── Driven Adapters
  adapters/
    persistence/                PrismaProductRepository, PrismaOrderRepository, tx helpers
    payment/
      stub.payment-gateway.ts   Deterministic in-memory adapter for local/CI tests
      external_gateway/                    Sandbox HTTP client, SHA-256 integrity signer, status mapper
```

**Railway Oriented Programming (ROP):** Use cases return `ResultAsync<T, E>` from `neverthrow` and chain operations via `.andThen()` and `.map()`. Controllers contain zero business logic—they simply map incoming DTOs to commands, invoke the use case, and translate the `Result` into an HTTP response via `unwrapResult`.

### Payment Gateway Injection (`PAYMENT_GATEWAY_PORT`)

| `PAYMENT_GATEWAY` | Adapter Class | DB Provider | Purpose |
| :--- | :--- | :--- | :--- |
| `stub` | `StubPaymentGateway` | `FAKE` | Local dev & automated tests; approves/declines by token with zero network calls |
| `external_gateway` | `ExternalGatewayPaymentGateway` | `EXTERNAL_GATEWAY` | Live sandbox integration with SHA-256 payload integrity signatures |

> **Fail-Fast Guarantee:** If `PAYMENT_GATEWAY=external_gateway` is set without valid credentials, `PaymentConfigModule` aborts startup immediately rather than silently falling back to the stub adapter.

### 4.2 Frontend Layering (`apps/web/src/modules/<module>/`)

- **Presentation:** Vue 3 `<script setup>` pages and modal components.
- **Vuex Store (**`store.ts`**):** Orchestrates actions, commits mutations, triggers toast notifications, and manages `sessionStorage` persistence.
- **Application:** Pure use cases (`TokenizeCardUseCase`, `PlaceOrderAndPayUseCase`) operating against `CardTokenizerPort` and `CheckoutPaymentPort`.
- **Infrastructure:** Axios repositories targeting `/api` and `/external-gateway-api`, plus `jose` JWE encryption (`RSA-OAEP-256` / `A256GCM`).

### 4.3 Shared Workspace Packages

- `@checkout-flow/catalog`**:** Single source of truth for fees (`CHECKOUT_BASE_FEE = 5000`, `CHECKOUT_DELIVERY_FEE = 8000`), total calculations, status/provider codes, countries, ID types, and stub test cards.
- `@checkout-flow/validation`**:** Shared Visa/Mastercard BIN detection, Luhn checksum validation, expiry parsing, and phone formatting rules.

### 4.4 End-to-End Payment Sequence

```mermaid
sequenceDiagram
    actor Customer
    participant Web as Vue SPA (Vuex)
    participant API as NestJS API
    participant PG as Payment Gateway
    participant DB as Aurora PostgreSQL

    Customer->>Web: Submits delivery & card details
    Web->>PG: POST /tokens/cards (JWE encrypted via /external-gateway-api)
    PG-->>Web: Opaque card token
    Web->>API: POST /orders (Header: Idempotency-Key)
    API->>DB: Upsert customer + PENDING order + lock & reserve stock (tx)
    DB-->>API: orderUid & transactionUid (PENDING)
    API-->>Web: Order created
    Web->>PG: GET merchant acceptance token
    Web->>API: POST /transactions/:uid/pay (token + acceptance + delivery)
    API->>PG: POST /transactions (with SHA-256 integrity signature)
    PG-->>API: APPROVED / DECLINED
    API->>DB: Update transaction, commit/release stock, insert Delivery (tx)
    DB-->>API: Final state
    API-->>Web: Payment outcome
    Web->>Customer: Show result modal & redirect to catalog
```

---

## 5. Data Model & Integrity

PostgreSQL (Aurora Serverless v2 in AWS; `postgres:16-alpine` locally) managed via **Prisma 7** (`apps/api/prisma/schema.prisma`). Every table uses an internal `SERIAL` primary key (`id`) paired with a public UUID (`uid`), timestamps (`created_at`, `updated_at`), and `snake_case` column mappings.

**View Full Entity-Relationship Diagram (Mermaid)**

```mermaid
erDiagram
    PRODUCT ||--o{ IMAGE : has
    PRODUCT ||--o{ ORDER_ITEM : appears_in
    IDENTIFICATION_TYPE ||--o{ CUSTOMER : types
    CUSTOMER ||--o{ ORDER : places
    ORDER_STATUS ||--o{ ORDER : classifies
    ORDER ||--|{ ORDER_ITEM : contains
    ORDER ||--o| PAYMENT : paid_through
    ORDER ||--o| DELIVERY : delivered_to
    PAYMENT ||--o{ TRANSACTION : records
    TRANSACTION_STATUS ||--o{ TRANSACTION : classifies
    TRANSACTION_TYPE ||--o{ TRANSACTION : classifies
    PAYMENT_PROVIDER ||--o{ TRANSACTION : executes

    PRODUCT {
        int id PK
        uuid uid UK
        string sku UK
        string name
        string description
        decimal price
        int stock
        int reserved_stock
        datetime deleted_at
    }
    IMAGE {
        int id PK
        uuid uid UK
        string url
        int product_id FK
    }
    IDENTIFICATION_TYPE {
        int id PK
        string code UK
        string name
    }
    CUSTOMER {
        int id PK
        uuid uid UK
        string first_name
        string last_name
        string email
        string phone
        int identification_type_id FK
        string identification_number
    }
    ORDER_STATUS {
        int id PK
        string code UK
        string badge_color
    }
    ORDER {
        int id PK
        uuid uid UK
        string number UK
        int customer_id FK
        int order_status_id FK
        decimal subtotal
        decimal base_fee
        decimal delivery_fee
        decimal discount
        decimal tax
        decimal total
        char currency
    }
    ORDER_ITEM {
        int id PK
        uuid uid UK
        int order_id FK
        int product_id FK
        string product_name
        string product_sku
        int quantity
        decimal unit_price
        decimal subtotal
    }
    PAYMENT {
        int id PK
        uuid uid UK
        int order_id UK
        decimal amount
        char currency
        string idempotency_key UK
        string request_hash
    }
    TRANSACTION {
        int id PK
        uuid uid UK
        int payment_id FK
        int transaction_status_id FK
        int transaction_type_id FK
        int payment_provider_id FK
        string provider_ref
        int installments
        char card_last4
        int card_exp_month
        int card_exp_year
    }
    TRANSACTION_STATUS {
        int id PK
        string code UK
        string badge_color
    }
    TRANSACTION_TYPE {
        int id PK
        string code UK
        string name
    }
    PAYMENT_PROVIDER {
        int id PK
        string code UK
        string name
    }
    DELIVERY {
        int id PK
        uuid uid UK
        int order_id UK
        string first_name
        string last_name
        string email
        string phone
        string identification_type_code
        string identification_number
        string address
        string city
        string state
        string zip
        string country
    }
```



### Core Tables & Business Rules

| Table | Purpose | Key Invariants |
| :--- | :--- | :--- |
| `products` | Storefront catalog | Unique `sku`; soft-deleted via `deleted_at`; `reserved_stock` tracks units held by active `PENDING` orders |
| `customers` | Buyer directory | Unique composite `(identification_type_id, identification_number)` enabling idempotent upserts |
| `orders` | Order lifecycle | Transitions `PENDING` → `PAID` / `FAILED` / `CANCELLED`; snapshots `subtotal`, `base_fee`, `delivery_fee`, and `total` |
| `order_items` | Line items | Snapshots `product_name`, `product_sku`, and `unit_price` so historical orders remain immutable |
| `payments` | Payment intent (1:1 order) | Enforces unique `idempotency_key` + SHA-256 `request_hash` (reusing a key with an altered payload returns `409 Conflict`) |
| `transactions` | Gateway attempts | Stores only PCI-safe metadata (`provider_ref`, `installments`, `card_last4`, `card_exp_month`, `card_exp_year`) |
| `deliveries` | Shipping details (1:1 order) | Inserted atomically inside the same DB transaction that finalizes payment |

### Reference Seed Codes

ID Types (`CC`, `CE`, `NIT`, `PP`) · Order Statuses (`PENDING`, `PAID`, `FAILED`, `CANCELLED`) · Transaction Statuses (`PENDING`, `APPROVED`, `DECLINED`, `VOIDED`, `ERROR`, `PROCESSING`) · Transaction Types (`PAYMENT`, `REFUND`) · Providers (`FAKE`, `EXTERNAL_GATEWAY`) · Currency (`COP`).

---

## 6. REST API & Swagger

- **Local Base URL:** `http://localhost:3000`
- **Production Base URL:** `https://d1byyzvcrtkfci.cloudfront.net/api`

### 6.1 Endpoints

| Method | Path | Description | Notes |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Service health check | Used by ALB target group; returns `{"status":"ok"}` |
| `GET` | `/products?page=1&pageSize=10` | Paginated product list | Lazily releases expired stock reservations before querying |
| `GET` | `/products/:uid` | Single product details | Lookup by public UUID |
| `POST` | `/products` | Create product | Admin/API CRUD endpoint |
| `PATCH` | `/products/:uid` | Update product | Partial update |
| `DELETE` | `/products/:uid` | Delete product | Soft delete (`deleted_at`) |
| `POST` | `/customers` | Upsert customer | Matches on `(identificationType, identificationNumber)` |
| `POST` | `/orders` | Create `PENDING` order | **Requires** `Idempotency-Key` header; reserves stock atomically |
| `GET` | `/orders/paid?page=1&pageSize=10` | Paid orders list | Every order with `OrderStatusCode.PAID`, newest first, paginated like `/products` |
| `GET` | `/orders/:uid` | Order detail | Full customer (incl. identification type), items, totals, payment, **all** transactions (latest first) and delivery (when assigned); `404` when unknown |
| `POST` | `/transactions/:uid/pay` | Execute card charge | Returns `200` with final transaction outcome (`APPROVED` / `DECLINED`) |
| `GET` | `/transactions/:uid` | Transaction detail | Status, provider reference, masked card (`last4`/expiry), linked order + payment amount; `404` when unknown |

### API Conventions

- Global `ValidationPipe` configured with `whitelist: true`, `forbidNonWhitelisted: true`, and `transform: true` (unknown properties trigger `400 Bad Request`).
- Standardized error payloads (`{ statusCode, error, message }`) mapped via domain error translators and `PrismaExceptionFilter`.
- All monetary amounts use **COP** (`Decimal(12, 2)`).

### 6.2 Swagger / OpenAPI

Interactive documentation is available locally at `http://localhost:3000/docs` (`Forma API v1.0`) and in production at `https://d1byyzvcrtkfci.cloudfront.net/api/docs`

```dotenv
SWAGGER_API_URL=
```

| `SWAGGER_API_URL`                 | OpenAPI `servers`       | "Try it out" hits                          |
| :-------------------------------- | :---------------------- | :----------------------------------------- |
| *(unset)*                         | `http://localhost:3000` | Direct to Nest (local, no proxy)           |
| `https://<cloudfront-domain>/api` | that exact URL          | `https://<cloudfront-domain>/api/products` |

> **Why not** `setGlobalPrefix('api')`**:** the `/api` segment exists only at the edge (Vite dev proxy locally, CloudFront Function in production). A global prefix would also prefix `/health` and break the ALB target-group probe. The proxy is declared via `SWAGGER_API_URL` / OpenAPI `servers` instead. In production the value lives in **AWS Secrets Manager** (`checkout-flow-dev/api` → `SWAGGER_API_URL`, seeded by Terraform from the CloudFront domain + `/api`; see [§10.3](#103-compute--database-api-module)).

---

## 7. Environment Variables

Templates are provided at `apps/api/.env.example` and `apps/web/.env.example`.

### 7.1 Backend (`apps/api/.env`)

| Variable | Required | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | Yes | PostgreSQL connection string (`postgresql://user:pass@host:5432/db?schema=public`) |
| `PAYMENT_GATEWAY` | Yes | `stub` (local/CI) or `external_gateway` (live sandbox) |
| `EXTERNAL_GATEWAY_PRIVATE_KEY` | If `external_gateway` | Gateway private key (stored in AWS Secrets Manager in prod) |
| `EXTERNAL_GATEWAY_INTEGRITY_SECRET` | If `external_gateway` | Secret used to compute SHA-256 charge integrity signatures |
| `EXTERNAL_GATEWAY_EVENTS_SECRET` | Optional | Webhook event verification secret |
| `EXTERNAL_GATEWAY_BASE_URL` | If `external_gateway` | Sandbox API base URL (e.g., `https://<gateway-host>/v1`) |
| `PORT` | Optional | HTTP server port (defaults to `3000`) |
| `NODE_ENV` | Optional | Runtime mode (`production` in ECS) |
| `SWAGGER_API_URL` | Optional | Public base URL the Swagger UI executes against (proxy prefix included, e.g. `https://<cloudfront-domain>/api`). Unset: `http://localhost:3000`. In production it is injected from AWS Secrets Manager |

> Startup configuration is strictly validated via **Joi** (`config.validation.ts`). Missing or invalid variables prevent the server from booting.

### 7.2 Frontend (`apps/web/.env`)

| Variable | Description |
| :--- | :--- |
| `VITE_EXTERNAL_GATEWAY_PUBLIC_KEY` | Sandbox **public** key embedded into the frontend bundle at build time |
| `VITE_EXTERNAL_GATEWAY_BASE_URL` | **Local dev only:** configures Vite's `/external-gateway-api` dev proxy |
| `VITE_API_BASE_URL` | Optional override; defaults to relative `/api` path |

---

## 8. Backend (NestJS)

- **Runtime & Framework:** NestJS 12 on Express, ESM modules, TypeScript, Prisma 7 (`@prisma/adapter-pg`), `class-validator`, and Joi.
- **Prisma 7 Setup:** Client code generates into `src/generated/prisma` and is imported via the `#prisma` subpath import defined in `package.json`. CLI migrations are driven by `prisma7.config.ts`.
- **Database Concurrency:** Order creation and payment finalization execute inside explicit Prisma interactive transactions with row-level locking on `products` to guarantee zero overselling under concurrent checkouts.

---

## 9. Frontend (Vue 3 + Vuex 4)

- **Stack:** Vue 3.5 (`<script setup>`), Vite 8, Vue Router 5, Vuex 4, Tailwind CSS 4, `shadcn-vue` (Reka UI), `axios`, `neverthrow`, and `jose`.
- **Client-Side Encryption:** `TokenizeCardUseCase` validates card inputs and encrypts the payload in-browser using JWE (`RSA-OAEP-256` + `A256GCM`) against the gateway's public key via `POST /external-gateway-api/tokens/cards`. Raw card numbers and CVVs are wiped from memory immediately after tokenization.
- **Mobile-First UI:** Responsive grid and slide-over cart/summary drawers tailored down to `375px` viewports (iPhone SE).

### 9.1 Stub Tokens (API-Level Testing)

When `PAYMENT_GATEWAY=stub`, `StubPaymentGateway` resolves charges deterministically using tokens exported by `@checkout-flow/catalog`:

| Stub Token | Simulated Gateway Response |
| :--- | :--- |
| `tok_stub_approved` | `APPROVED` |
| `tok_stub_declined` | `DECLINED` |
| Any other string | `DECLINED` *(Unknown test token)* |

---

## 10. AWS Infrastructure (Terraform)

All cloud resources for the `dev` environment are provisioned in `us-east-2` (with global CloudFront edge locations) via Terraform (`infrastructure/`). Remote state is stored in S3 (`checkout-flow-tfstate`) with native state locking.

### 10.1 Cloud Architecture

```mermaid
flowchart TB
    U["Customer<br/>Mobile / Desktop"]

    subgraph GH["GitHub Actions (OIDC — Zero Static Keys)"]
        WA["deploy-web.yml<br/>Test → Build → S3 Sync"]
        AA["deploy-api.yml<br/>Test → Docker → ECR → ECS"]
    end

    subgraph EDGE["CloudFront Distribution"]
        CF["Path-Based Behaviors"]
        F1["CF Function: strip /api"]
        F2["CF Function: strip /external-gateway-api"]
        F3["CF Function: SPA fallback"]
    end

    S3["Private S3 Bucket (OAC)<br/>Static SPA Assets"]
    ALB["Application Load Balancer (:80)<br/>Health Check: GET /health"]
    ECS["ECS Fargate (256 CPU / 512 MiB)<br/>NestJS API (:3000)"]
    ECR["Amazon ECR<br/>Scan-on-Push"]
    SM["AWS Secrets Manager<br/>DATABASE_URL + Gateway Keys"]
    DB[("Aurora PostgreSQL<br/>Serverless v2 (Scales to 0)")]
    PG["Payment Gateway Sandbox"]

    U -->|"HTTPS"| CF
    CF -->|"/* (default) & /assets/*"| S3
    CF -->|"/api/*"| F1 --> ALB
    CF -->|"/external-gateway-api/*"| F2 --> PG
    F3 -.->|"Rewrite to /index.html"| S3
    ALB --> ECS
    ECS -->|"TCP 5432"| DB
    ECS -.->|"Injects env at boot"| SM
    WA -.->|"OIDC AssumeRole"| S3
    WA -.->|"Invalidate /*"| CF
    AA -.->|"OIDC AssumeRole"| ECR
    AA -.->|"Force new deployment"| ECS
```

### 10.2 CloudFront Routing (`spa-frontend` module)

A single HTTPS domain serves the SPA and proxies both backend and gateway APIs same-origin:

| Path Pattern | Target Origin | Edge Function | Cache Policy |
| :--- | :--- | :--- | :--- |
| `/assets/*` | S3 (OAC) | None | `public, max-age=31536000, immutable` |
| `/*` (Default) | S3 (OAC) | Rewrites non-file routes to `/index.html` | `no-cache` (instant deploys) |
| `/api/*` | API ALB | Strips `/api` prefix | `no-cache` (forwards `Idempotency-Key`, `Authorization`) |
| `/external-gateway-api/*` | Gateway Sandbox | Strips `/external-gateway-api` prefix | `no-cache` |

### 10.3 Compute & Database (`api` module)

- **Database:** Aurora PostgreSQL 16.13 Serverless v2 (`0.5–4 ACU`), configured to pause to `0 ACU` during inactivity for near-zero idle cost.
- **Compute:** ECS Fargate (`0.25 vCPU`, `512 MiB` RAM) behind an internet-facing ALB with chained security groups (`CloudFront → ALB :80 → ECS :3000 → Aurora :5432`).
- **Secrets:** Terraform provisions the AWS Secrets Manager container with placeholder values and `lifecycle { ignore_changes = [secret_string] }`, allowing live sandbox keys to be populated safely via the AWS Console without Terraform drift.

### 10.4 Initial Deployment with Terraform (Step-by-Step)

```bash
# 1. Create remote state S3 bucket (one-time setup)
aws s3api create-bucket --bucket checkout-flow-tfstate --region us-east-1
aws s3api put-bucket-versioning --bucket checkout-flow-tfstate \
  --versioning-configuration Status=Enabled

# 2. Initialize environment files
cd infrastructure/environments/dev
cp backend.hcl.example backend.hcl
cp terraform.tfvars.example terraform.tfvars

# 3. Populate required variables in terraform.tfvars:
#    project, environment, aws_region, web_bucket_name,
#    api_image_uri        (ECR repository image URI)
#    external_gateway_origin_domain  (Sandbox gateway hostname)
#    external_gateway_origin_path    ("/v1" for sandbox)
#    api_origin_domain    (Leave empty "" on initial apply; see step 5)

# 4. Provision base infrastructure
terraform init -backend-config=backend.hcl
terraform apply

# 5. Wire ALB hostname into CloudFront /api/* behavior
terraform output api_service_host
#    Copy the ALB DNS output into `api_origin_domain` in terraform.tfvars, then re-apply:
terraform apply

# 6. Run Prisma migrations and seed data against Aurora
export DATABASE_URL="$(aws secretsmanager get-secret-value \
  --secret-id checkout-flow-dev/api --region us-east-2 \
  --query SecretString --output text | python3 -c 'import json,sys; print(json.load(sys.stdin)["DATABASE_URL"])')"
pnpm --filter api exec prisma migrate deploy --config prisma7.config.ts
pnpm --filter api run db:seed

# 7. Export outputs for GitHub Actions configuration
terraform output
```

> **First Boot Note:** ECS requires an image tag present in ECR to stabilize. Push an initial Docker image (or trigger `deploy-api.yml`) after step 4 so the first Fargate task transitions to `RUNNING`.

---

## 11. CI/CD (GitHub Actions + OIDC)

Two path-filtered workflows automate testing and deployments on pushes to `main`. Both enforce **tests before deployment** (`needs: test`) and authenticate with AWS using short-lived **OIDC tokens** (`checkout-flow-dev-github-deploy` IAM role)—zero long-lived AWS credentials are stored in GitHub.

| Workflow         | Trigger Paths                           | Verification Job                 | Deployment Job                                                                                |
| :--------------- | :-------------------------------------- | :------------------------------- | :-------------------------------------------------------------------------------------------- |
| `deploy-web.yml` | `apps/web/**`, `packages/**`, lockfiles | Vitest + v8 coverage thresholds  | Vite production build → `aws s3 sync` → CloudFront `/*` invalidation                          |
| `deploy-api.yml` | `apps/api/**`, `packages/**`, lockfiles | Vitest unit suite (stub gateway) | Multi-stage Docker build → ECR push (`:<sha>`, `:latest`) → ECS task rollout & stability wait |

### Required GitHub Repository Variables

Configure under **Settings → Secrets and variables → Actions → Variables**:

| Variable | Value Source |
| :--- | :--- |
| `AWS_DEPLOY_ROLE_ARN` | `terraform output github_deploy_role_arn` |
| `WEB_BUCKET` | `terraform output web_bucket_name` |
| `CF_DISTRIBUTION_ID` | `terraform output cloudfront_distribution_id` |
| `API_ECR_REPOSITORY` | `checkout-flow-dev/api` |
| `ECS_CLUSTER` / `ECS_SERVICE` | `checkout-flow-dev-api` |
| `VITE_EXTERNAL_GATEWAY_PUBLIC_KEY` | Gateway sandbox public key |

---

## 12. Testing & Coverage

Unit and integration suites run on **Vitest** with **v8** coverage reporting.

### 12.1 Why Vitest and Not Jest

**Vitest** `5.1.2` — pinned at the same version in `apps/api`, `apps/web`, and `@checkout-flow/validation` — was chosen over Jest because it fits this stack with almost no duplicated configuration: the monorepo is **ESM-first** (`"type": "module"` in every package) and the web app is built with **Vite 8**, whereas Jest would have required a parallel transform/config pipeline to achieve the same result.

| Criterion | Vitest (chosen) | Jest (discarded) |
| :--- | :--- | :--- |
| Vue SFC + Vite reuse | `apps/web/vitest.config.ts` imports and merges the real `vite.config.ts` (`mergeConfig`), reusing the Vue plugin, Tailwind CSS plugin, and the `@` alias | Would need a separate `vue-jest`/`babel-jest` transform chain plus its own `moduleNameMapper` duplicating the Vite setup |
| Native ESM | Runs `.ts` files as ESM out of the box, matching NestJS 12 and the `"type": "module"` packages | ESM support is still experimental (`--experimental-vm-modules`) and frequently needs workarounds for ESM-only dependencies |
| TypeScript path aliases | Both API configs (`vitest.config.ts`, `vitest.config.e2e.ts`) use `resolve.tsconfigPaths: true`; the unit config also aliases the `#prisma` subpath import to the generated TypeScript source (`src/generated/prisma/client.ts`) instead of `dist/` | Would require `moduleNameMapper` entries mirroring `tsconfig.json` and a `ts-jest`/SWC transform |
| DOM environment | `environment: 'jsdom'` declared inline in `apps/web/vitest.config.ts` | Requires the separate `jest-environment-jsdom` package since Jest 28 |
| Coverage | `@vitest/coverage-v8` reports coverage from Node's native V8 instrumentation (no extra Istanbul/Babel instrumentation step); the web workspace enforces its 80% thresholds in `vitest.config.ts` | Default Istanbul coverage adds a source-instrumentation transform on top of the test transform |
| Speed | Transpiles through the Vite pipeline with on-demand transforms and test rerun caching — relevant for a suite of **817 tests across 128 files** | Generally slower cold starts in ESM/TypeScript projects due to the additional transform layer |
| Familiarity | Jest-compatible API (`describe`, `it`, `expect`, `beforeEach`); only the mock namespace changes (`vi.fn()` / `vi.mock()` instead of `jest.*`), and `globals: true` is enabled in the API configs | Native to NestJS default templates, but historically geared to CommonJS projects |

In short: Jest is a mature, perfectly valid runner — and in a CommonJS NestJS project without Vite it would be a sensible default. Here, however, it would mean maintaining two build pipelines (Vite for the app, Jest/Babel for the tests), experimental ESM flags, and hand-mirrored alias/transform configuration for every workspace. Vitest removes that duplication: one runner, one Vite transform pipeline, and one coverage provider serve the API, the web app, and the shared validation package, which also keeps CI (`pnpm test` via Turbo, gating both deploy workflows) uniform.

### 12.2 Coverage Summary

| Workspace Package | Test Files | Total Tests | Statements | Branches | Functions | Lines |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `apps/api` | 71 | **406** | **98.20%** | 90.45% | 96.79% | 98.16% |
| `apps/web` | 52 | **346** | **88.36%** | 87.48% | 83.88% | 88.31% |
| `@checkout-flow/validation` | 5 | **65** | **94.28%** | 83.87% | 100% | 100% |
| **Total** | **128** | **817** | — | — | — | — |

Both applications exceed the **80%** coverage target (`apps/web` enforces thresholds directly in `vitest.config.ts`).

### 12.3 Running Tests

```bash
pnpm test                                        # Run all 817 tests via Turbo
pnpm --filter api run test:cov                   # API unit tests + v8 coverage
pnpm --filter api run test:e2e                   # API end-to-end tests
pnpm --filter web run test:coverage              # Web unit tests + HTML coverage report
pnpm --filter @checkout-flow/validation run test # Shared validation library tests
```

---

## 13. Security Posture

- **Zero Server-Side Card Exposure (Minimal PCI Scope):** Card numbers and CVVs are encrypted in the browser via JWE (`jose`) and exchanged directly with the payment gateway. Our API and database only ever receive opaque tokens and safe metadata (`last4`, expiry).
- **Secrets & Identity Management:** Gateway private keys live exclusively in AWS Secrets Manager; GitHub Actions authenticates via federated OIDC roles with least-privilege IAM policies.
- **Idempotency & Payload Integrity:** `POST /orders` requires a unique `Idempotency-Key` paired with a SHA-256 `request_hash` to block duplicate charges or payload tampering. Outbound charges are signed with SHA-256 integrity hashes.
- **Network Isolation & Edge Hardening:** Private S3 origin via CloudFront OAC, strict security group chaining (`ALB → ECS → Aurora`), encrypted storage at rest, HTTPS redirection, HSTS (`preload`), `X-Frame-Options: DENY`, `nosniff`, and the Swagger UI executed against `SWAGGER_API_URL` (public URL via the `/api` proxy; unset → localhost).

---

## 14. Docker

`apps/api/Dockerfile` implements a 3-stage `node:26-alpine` build (`deps → build → runtime`) with `openssl` and `libc6-compat` for Prisma engine compatibility:

```bash
# Build and run the production API container locally
docker build -f apps/api/Dockerfile -t checkout-flow-api .
docker run --rm -p 3000:3000 --env-file apps/api/.env checkout-flow-api
curl http://localhost:3000/health
```

*(Or run both PostgreSQL and the API together via* `docker compose up --build db api`*.)*

---

## 15. Troubleshooting

| Symptom | Root Cause | Resolution |
| :--- | :--- | :--- |
| `P1001: Can't reach database server` | PostgreSQL container is down or still initializing | Run `docker compose up -d db`, wait for the health check, and verify `DATABASE_URL` |
| API fails on boot with `PAYMENT_GATEWAY` error | Missing `.env` file | Copy `cp apps/api/.env.example apps/api/.env` (defaults to `stub`) |
| `Cannot find module '#prisma'` / `Cannot find module '.../dist/generated/prisma/client.js'` | Prisma client not generated, or a stale `dist/` build is shadowing the generated source on a fresh clone | Run `pnpm --filter api exec prisma generate --schema prisma/schema.prisma`, then delete `apps/api/dist` (optional) — the seed and `pnpm dev` resolve the generated source directly and need no prior build |
| *"Card payments are not configured"* in UI | `VITE_EXTERNAL_GATEWAY_PUBLIC_KEY` is unset | Add it to `apps/web/.env` (local) or GitHub Variables (AWS) and rebuild |
| Local tokenization returns `404` on `/external-gateway-api` | `VITE_EXTERNAL_GATEWAY_BASE_URL` is missing | Set `VITE_EXTERNAL_GATEWAY_BASE_URL` in `apps/web/.env` and restart Vite |
| Product stock appears locked after abandoned checkout | Active 30-minute `PENDING` reservation | Wait 30 minutes or trigger `GET /products` / `POST /orders` to lazily release expired holds |
| CloudFront `/api/*` serves `index.html` or `404` | `api_origin_domain` was left blank in `terraform.tfvars` | Complete step 5 in [§10.4](#104-initial-deployment-with-terraform-step-by-step) with the ALB DNS name |

---

## 16. Key Architectural Decisions

- **Symmetric Hexagonal Architecture + ROP:** Separating domain rules from NestJS, Vuex, and Prisma keeps business logic 100% pure and testable. Using `neverthrow` (`ResultAsync`) turns domain failures into explicit return types rather than untyped exceptions.
- **Vitest over Jest for Testing:** Vitest (`5.1.2`, `@vitest/coverage-v8`) reuses the existing Vite pipeline (`apps/web/vitest.config.ts` merges `vite.config.ts`), runs native ESM/TypeScript with `tsconfigPaths` and the `#prisma` source alias in `apps/api`, and needs no separate `jest-environment-jsdom` or Istanbul instrumentation — see [§12.1](#121-why-vitest-and-not-jest).
- **Same-Origin Edge Routing via CloudFront:** Routing `/api/`* and `/external-gateway-api/*` through CloudFront Functions eliminates CORS preflight latency and cross-origin cookie/header friction on the critical checkout path.
- **Two-Phase Order & Payment Lifecycle:** Decoupling `POST /orders` (stock reservation) from `POST /transactions/:uid/pay` (gateway execution) ensures safe idempotent retries without risking double-sold inventory or orphaned charges.
- **Zero-Cron Lazy Reservation Cleanup:** Evaluating reservation TTLs (`30 min`) during stock reads and order creation avoids infrastructure overhead while keeping inventory consistent.
- **Cost-Optimized Cloud Footprint:** Aurora Serverless v2 auto-pause (`0 ACU`), single-task Fargate (`256/512`), and S3/CloudFront hosting keep idle cloud costs near zero while preserving production-grade deployment patterns.