-- CreateTable
CREATE TABLE "payments" (
    "id" SERIAL NOT NULL,
    "uid" UUID NOT NULL,
    "order_id" INTEGER NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'COP',
    "idempotency_key" TEXT NOT NULL,
    "request_hash" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "transactions" ADD COLUMN "payment_id" INTEGER;

ALTER TABLE "transactions" ALTER COLUMN "payment_id" SET NOT NULL;

ALTER TABLE "transactions" DROP CONSTRAINT IF EXISTS "transactions_order_id_fkey";
DROP INDEX IF EXISTS "transactions_order_id_idx";

ALTER TABLE "transactions" DROP COLUMN "order_id";
ALTER TABLE "transactions" DROP COLUMN "amount";
ALTER TABLE "transactions" DROP COLUMN "currency";
ALTER TABLE "transactions" DROP CONSTRAINT IF EXISTS "transactions_idempotency_key_key";
ALTER TABLE "transactions" DROP COLUMN "idempotency_key";
ALTER TABLE "transactions" DROP COLUMN "request_hash";

CREATE UNIQUE INDEX "payments_uid_key" ON "payments"("uid");
CREATE UNIQUE INDEX "payments_order_id_key" ON "payments"("order_id");
CREATE UNIQUE INDEX "payments_idempotency_key_key" ON "payments"("idempotency_key");
CREATE INDEX "payments_order_id_idx" ON "payments"("order_id");

CREATE INDEX "transactions_payment_id_idx" ON "transactions"("payment_id");

ALTER TABLE "payments" ADD CONSTRAINT "payments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
