import {
  CARD_INSTALLMENT_OPTIONS,
  isCardInstallmentOption,
} from '@checkout-flow/catalog';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  ValidateBy,
  ValidateNested,
} from 'class-validator';
import { PayTransactionDeliveryDto } from './pay-transaction-delivery.dto.js';

export class PayTransactionDto {
  @ApiProperty({
    example: 'tok_stub_approved',
    maxLength: 255,
    description: 'Card token issued by the payment provider. Must match /^tok_[A-Za-z0-9_]+$/.',
  })
  @IsString()
  @Matches(/^tok_[A-Za-z0-9_]+$/, {
    message: 'cardToken must be a valid provider card token',
  })
  @MaxLength(255)
  cardToken: string;

  @ApiProperty({
    enum: CARD_INSTALLMENT_OPTIONS,
    example: 1,
    description: `Number of installments. Allowed values: ${CARD_INSTALLMENT_OPTIONS.join(', ')}.`,
  })
  @Type(() => Number)
  @IsInt()
  @ValidateBy({
    name: 'isCardInstallmentOption',
    validator: {
      validate: (value: unknown) =>
        typeof value === 'number' && isCardInstallmentOption(value),
      defaultMessage: () =>
        `installments must be one of: ${CARD_INSTALLMENT_OPTIONS.join(', ')}`,
    },
  })
  installments: number;

  @ApiProperty({
    example: 'acceptance-token',
    maxLength: 512,
    description: 'Payment provider terms acceptance token.',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  acceptanceToken: string;

  @ApiProperty({
    example: 'personal-auth-token',
    maxLength: 512,
    description: 'Personal data processing authorization token.',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  acceptPersonalAuth: string;

  @ApiProperty({ type: PayTransactionDeliveryDto })
  @ValidateNested()
  @Type(() => PayTransactionDeliveryDto)
  delivery: PayTransactionDeliveryDto;
}
