-- CreateIndex
CREATE INDEX "orders_order_status_id_created_at_idx" ON "orders"("order_status_id", "created_at");
