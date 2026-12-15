import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class TransactionDetailResponseDto {
  @ApiProperty({ example: '66666666-6666-4666-8666-666666666666', format: 'uuid' })
  transactionUid: string;

  @ApiProperty({ example: 'APPROVED', description: 'Transaction status code.' })
  status: string;

  @ApiProperty({ example: 'EXTERNAL_GATEWAY' })
  provider: string;

  @ApiPropertyOptional({ example: 'provider-ref-123', nullable: true })
  providerRef: string | null;

  @ApiProperty({ example: 1 })
  installments: number;

  @ApiPropertyOptional({ example: '4242', nullable: true, description: 'Masked card (last 4 digits only).' })
  cardLast4: string | null;

  @ApiPropertyOptional({ example: 12, nullable: true })
  cardExpMonth: number | null;

  @ApiPropertyOptional({ example: 2030, nullable: true })
  cardExpYear: number | null;

  @ApiProperty({ example: '11111111-1111-4111-8111-111111111111', format: 'uuid' })
  orderUid: string;

  @ApiProperty({ example: 'ORD-0001' })
  orderNumber: string;

  @ApiProperty({ example: 'PAID' })
  orderStatus: string;

  @ApiProperty({ example: '55555555-5555-4555-8555-555555555555', format: 'uuid' })
  paymentUid: string;

  @ApiProperty({ example: 2013000 })
  amount: number;

  @ApiProperty({ example: 'COP' })
  currency: string;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z', format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z', format: 'date-time' })
  updatedAt: Date;
}
