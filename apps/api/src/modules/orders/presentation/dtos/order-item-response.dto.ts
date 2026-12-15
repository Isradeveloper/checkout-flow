import { ApiProperty } from '@nestjs/swagger';

export class OrderItemResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: '22222222-2222-4222-8222-222222222222', format: 'uuid' })
  uid: string;

  @ApiProperty({ example: '33333333-3333-4333-8333-333333333333', format: 'uuid' })
  productUid: string;

  @ApiProperty({ example: 'Everyday Carry Tote' })
  productName: string;

  @ApiProperty({ example: 'BAG-TOTE-001' })
  productSku: string;

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiProperty({ example: 1000000 })
  unitPrice: number;

  @ApiProperty({ example: 2000000 })
  subtotal: number;
}
