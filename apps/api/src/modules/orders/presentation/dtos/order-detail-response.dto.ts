import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DeliveryResponseDto } from './delivery-response.dto.js';
import { OrderCustomerResponseDto } from './order-customer-response.dto.js';
import { OrderItemResponseDto } from './order-item-response.dto.js';
import { PaymentResponseDto } from './payment-response.dto.js';

export class OrderDetailResponseDto {
  @ApiProperty({ example: '11111111-1111-4111-8111-111111111111', format: 'uuid' })
  orderUid: string;

  @ApiProperty({ example: 'ORD-0001' })
  orderNumber: string;

  @ApiProperty({ example: 'PAID', description: 'Order status code (PENDING, PAID, FAILED, CANCELLED).' })
  status: string;

  @ApiProperty({ example: 'COP' })
  currency: string;

  @ApiProperty({ example: 2000000 })
  subtotal: number;

  @ApiProperty({ example: 5000 })
  baseFee: number;

  @ApiProperty({ example: 8000 })
  deliveryFee: number;

  @ApiProperty({ example: 0 })
  discount: number;

  @ApiProperty({ example: 0 })
  tax: number;

  @ApiProperty({ example: 2013000 })
  total: number;

  @ApiProperty({ type: OrderCustomerResponseDto })
  customer: OrderCustomerResponseDto;

  @ApiProperty({ type: [OrderItemResponseDto] })
  items: OrderItemResponseDto[];

  @ApiPropertyOptional({ type: PaymentResponseDto, nullable: true })
  payment: PaymentResponseDto | null;

  @ApiPropertyOptional({ type: DeliveryResponseDto, nullable: true })
  delivery: DeliveryResponseDto | null;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z', format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z', format: 'date-time' })
  updatedAt: Date;
}
