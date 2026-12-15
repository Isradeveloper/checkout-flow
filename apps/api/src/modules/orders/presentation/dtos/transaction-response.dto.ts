import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class TransactionResponseDto {
  @ApiProperty({ example: 20 })
  id: number;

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

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z', format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z', format: 'date-time' })
  updatedAt: Date;
}
