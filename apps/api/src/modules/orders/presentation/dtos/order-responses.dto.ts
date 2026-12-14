import { OrderStatusCode } from '@checkout-flow/catalog';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

const ORDER_STATUS_CODES = Object.values(OrderStatusCode);

export class CreatePendingOrderItemResponseDto {
  @ApiProperty({ example: '8edf219f-ddee-4c11-9b52-ad2ffa9eef2f', format: 'uuid' })
  productUid: string;

  @ApiProperty({ example: 'Everyday Carry Tote' })
  productName: string;

  @ApiProperty({ example: 1 })
  quantity: number;

  @ApiProperty({ example: 2000000 })
  unitPrice: number;

  @ApiProperty({ example: 2000000 })
  subtotal: number;
}

export class CreatePendingOrderResponseDto {
  @ApiProperty({ example: '11111111-1111-4111-8111-111111111111', format: 'uuid' })
  orderUid: string;

  @ApiProperty({ example: 'ORD-0001' })
  orderNumber: string;

  @ApiProperty({
    example: '22222222-2222-4222-8222-222222222222',
    format: 'uuid',
    description: 'Transaction created together with the order; used in POST /transactions/:uid/pay.',
  })
  transactionUid: string;

  @ApiProperty({ enum: ORDER_STATUS_CODES, example: 'PENDING' })
  status: string;

  @ApiProperty({ example: 'COP' })
  currency: string;

  @ApiProperty({ type: [CreatePendingOrderItemResponseDto] })
  items: CreatePendingOrderItemResponseDto[];

  @ApiProperty({ example: 2000000 })
  subtotal: number;

  @ApiProperty({ example: 5000 })
  baseFee: number;

  @ApiProperty({ example: 8000 })
  deliveryFee: number;

  @ApiProperty({ example: 2013000 })
  total: number;
}

export class OrderItemIssueResponseDto {
  @ApiProperty({
    example: 'PRODUCT_NOT_FOUND',
    enum: ['PRODUCT_NOT_FOUND', 'PRICE_MISMATCH', 'INSUFFICIENT_STOCK'],
  })
  code: string;

  @ApiProperty({ example: '11111111-1111-4111-8111-111111111111', format: 'uuid' })
  productUid: string;

  @ApiProperty({ example: null, nullable: true })
  productName: string | null;

  @ApiProperty({ example: 'Product 11111111-1111-4111-8111-111111111111 is no longer available' })
  message: string;

  @ApiPropertyOptional({ example: 2000000 })
  expectedUnitPrice?: number;

  @ApiPropertyOptional({ example: 2100000 })
  currentUnitPrice?: number;

  @ApiPropertyOptional({ example: 5 })
  requestedQuantity?: number;

  @ApiPropertyOptional({ example: 0 })
  availableStock?: number;
}

/**
 * 409 body for ORDER_ITEMS_INVALID only: { message, code, issues }.
 * No `error` / `statusCode` fields (Nest returns the object as-is).
 * Registered via @ApiExtraModels on the controller method: a manual `content`/`oneOf`
 * response does not trigger model exploration by itself.
 */
export class OrderItemsInvalidErrorResponseDto {
  @ApiProperty({ example: 'Cart is out of date' })
  message: string;

  @ApiProperty({ example: 'ORDER_ITEMS_INVALID' })
  code: string;

  @ApiProperty({ type: [OrderItemIssueResponseDto] })
  issues: OrderItemIssueResponseDto[];
}

/**
 * 409 body for ORDER_IDEMPOTENCY_KEY_REUSED only: { message, code } — NO `issues`.
 */
export class IdempotencyKeyReusedErrorResponseDto {
  @ApiProperty({ example: 'Idempotency-Key was already used with a different request' })
  message: string;

  @ApiProperty({ example: 'ORDER_IDEMPOTENCY_KEY_REUSED' })
  code: string;
}
