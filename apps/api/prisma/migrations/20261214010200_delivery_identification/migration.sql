-- AlterTable deliveries
ALTER TABLE "deliveries"
ADD COLUMN "identification_type_code" TEXT NOT NULL,
ADD COLUMN "identification_number" TEXT NOT NULL;
