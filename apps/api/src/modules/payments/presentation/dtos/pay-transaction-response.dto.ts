import {
  OrderStatusCode,
  TransactionStatusCode,
} from '@checkout-flow/catalog';
import { ApiProperty } from '@nestjs/swagger';

const ORDER_STATUS_CODES = Object.values(OrderStatusCode);
const TRANSACTION_STATUS_CODES = Object.values(TransactionStatusCode);

export class PayTransactionResponseDto {
  @ApiProperty({ example: '11111111-1111-4111-8111-111111111111', format: 'uuid' })
  orderUid: string;

  @ApiProperty({ example: 'ORD-0001' })
  orderNumber: string;

  @ApiProperty({ enum: ORDER_STATUS_CODES, example: 'PAID' })
  orderStatus: string;

  @ApiProperty({ example: '22222222-2222-4222-8222-222222222222', format: 'uuid' })
  transactionUid: string;

  @ApiProperty({ enum: TRANSACTION_STATUS_CODES, example: 'APPROVED' })
  transactionStatus: string;

  @ApiProperty({
    example: 'provider-ref-123',
    nullable: true,
    description: 'Payment provider reference; null until charged.',
  })
  providerRef: string | null;

  @ApiProperty({ example: 'COP' })
  currency: string;

  @ApiProperty({ example: 2000000, description: 'Total charged for the order.' })
  amount: number;

  @ApiProperty({
    example: false,
    description: 'true when the transaction had already been paid and this response is a replay.',
  })
  replayed: boolean;
}
