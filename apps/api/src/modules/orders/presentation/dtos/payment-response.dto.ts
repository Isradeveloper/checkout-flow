import { ApiProperty } from '@nestjs/swagger';
import { TransactionResponseDto } from './transaction-response.dto.js';

export class PaymentResponseDto {
  @ApiProperty({ example: 5 })
  id: number;

  @ApiProperty({ example: '55555555-5555-4555-8555-555555555555', format: 'uuid' })
  uid: string;

  @ApiProperty({ example: 2013000 })
  amount: number;

  @ApiProperty({ example: 'COP' })
  currency: string;

  @ApiProperty({ type: [TransactionResponseDto] })
  transactions: TransactionResponseDto[];

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z', format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z', format: 'date-time' })
  updatedAt: Date;
}
