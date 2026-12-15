import {
  CARD_INSTALLMENT_OPTIONS,
  isCardInstallmentOption,
} from '@checkout-flow/catalog';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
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

  @ApiPropertyOptional({
    example: '4242',
    description:
      'Last 4 digits of the card being charged (masked metadata only — never the full PAN). ' +
      'Optional; the provider-reported value takes precedence when available.',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}$/, {
    message: 'cardLast4 must be exactly 4 digits',
  })
  cardLast4?: string;

  @ApiPropertyOptional({
    example: 12,
    minimum: 1,
    maximum: 12,
    description: 'Card expiry month (1-12). Optional masked metadata.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  cardExpMonth?: number;

  @ApiPropertyOptional({
    example: 2030,
    minimum: 2000,
    maximum: 2100,
    description: 'Card expiry year (full year, e.g. 2030). Optional masked metadata.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  cardExpYear?: number;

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
