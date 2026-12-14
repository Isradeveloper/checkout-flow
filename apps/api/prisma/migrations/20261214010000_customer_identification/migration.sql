-- CreateTable
CREATE TABLE "identification_types" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "identification_types_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "identification_type    s_code_key" ON "identification_types"("code");

-- DropIndex
DROP INDEX IF EXISTS "customers_email_key";

-- AlterTable
ALTER TABLE "customers"
ADD COLUMN "identification_type_id" INTEGER NOT NULL,
ADD COLUMN "identification_number" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "customers_identification_type_id_idx" ON "customers"("identification_type_id");

-- CreateIndex
CREATE INDEX "customers_email_idx" ON "customers"("email");

-- CreateIndex
CREATE UNIQUE INDEX "customers_identification_type_id_identification_number_key"
ON "customers"("identification_type_id", "identification_number");

-- AddForeignKey
ALTER TABLE "customers"
ADD CONSTRAINT "customers_identification_type_id_fkey"
FOREIGN KEY ("identification_type_id") REFERENCES "identification_types"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
