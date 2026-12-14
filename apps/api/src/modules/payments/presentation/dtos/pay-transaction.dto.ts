import {
  CARD_INSTALLMENT_OPTIONS,
  isCardInstallmentOption,
} from '@checkout-flow/catalog';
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
  @IsString()
  @Matches(/^tok_[A-Za-z0-9_]+$/, {
    message: 'cardToken must be a valid provider card token',
  })
  @MaxLength(255)
  cardToken: string;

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

  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  acceptanceToken: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  acceptPersonalAuth: string;

  @ValidateNested()
  @Type(() => PayTransactionDeliveryDto)
  delivery: PayTransactionDeliveryDto;
}
