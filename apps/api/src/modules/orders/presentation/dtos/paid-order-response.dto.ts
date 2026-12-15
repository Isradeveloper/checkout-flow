import { ApiProperty } from '@nestjs/swagger';
import { OrderItemResponseDto } from './order-item-response.dto.js';

export class PaidOrderResponseDto {
  @ApiProperty({ example: '11111111-1111-4111-8111-111111111111', format: 'uuid' })
  orderUid: string;

  @ApiProperty({ example: 'ORD-0001' })
  orderNumber: string;

  @ApiProperty({ example: 'PAID' })
  status: string;

  @ApiProperty({ example: 'COP' })
  currency: string;

  @ApiProperty({ example: 10 })
  customerId: number;

  @ApiProperty({ example: 2000000 })
  subtotal: number;

  @ApiProperty({ example: 5000 })
  baseFee: number;

  @ApiProperty({ example: 8000 })
  deliveryFee: number;

  @ApiProperty({ example: 2013000 })
  total: number;

  @ApiProperty({ type: [OrderItemResponseDto] })
  items: OrderItemResponseDto[];


  @ApiProperty({ example: '2026-01-01T00:00:00.000Z', format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z', format: 'date-time' })
  updatedAt: Date;
}

export class PaidOrdersPaginationResponseDto {
  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 10 })
  pageSize: number;

  @ApiProperty({ example: 42 })
  totalItems: number;

  @ApiProperty({ example: 5 })
  totalPages: number;
}

export class ListPaidOrdersResponseDto {
  @ApiProperty({ type: [PaidOrderResponseDto] })
  items: PaidOrderResponseDto[];

  @ApiProperty({ type: PaidOrdersPaginationResponseDto })
  pagination: PaidOrdersPaginationResponseDto;
}
