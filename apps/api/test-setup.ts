// Test-only env defaults. CI has no .env file, and config.validation.ts
// throws at import time if DATABASE_URL/PAYMENT_GATEWAY are missing.
// These values are never used to reach a real database (unit tests mock
// Prisma), they only satisfy the import-time validation.
process.env.DATABASE_URL ??=
  'postgresql://test:test@localhost:5432/checkout_flow_test?schema=public&sslmode=disable';
process.env.PAYMENT_GATEWAY ??= 'stub';
process.env.NODE_ENV ??= 'test';
