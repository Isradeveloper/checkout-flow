-- AlterTable transactions
ALTER TABLE "transactions"
ADD COLUMN "installments" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN "card_last4" CHAR(4),
ADD COLUMN "card_exp_month" INTEGER,
ADD COLUMN "card_exp_year" INTEGER;
