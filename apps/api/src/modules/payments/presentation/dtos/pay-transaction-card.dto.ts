import {
  CARD_INSTALLMENT_OPTIONS,
  isCardInstallmentOption,
} from '@checkout-flow/catalog';
import {
  CARD_CVV_MAX_LENGTH,
  CARD_CVV_MESSAGE,
  CARD_EXPIRY_EXPIRED_MESSAGE,
  CARD_EXPIRY_FORMAT_MESSAGE,
  CARD_EXPIRY_PATTERN,
  CARD_NUMBER_DISPLAY_MAX_LENGTH,
  CARD_NUMBER_MESSAGE,
  isCardExpiryValid,
  isCardNumberValid,
  isCvvValid,
  onlyDigits,
} from '@checkout-flow/validation';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  ValidateBy,
} from 'class-validator';

export class PayTransactionCardDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(CARD_NUMBER_DISPLAY_MAX_LENGTH)
  @ValidateBy({
    name: 'isCardNumberValid',
    validator: {
      validate: (value: unknown) =>
        typeof value === 'string' && isCardNumberValid(onlyDigits(value)),
      defaultMessage: () => CARD_NUMBER_MESSAGE,
    },
  })
  number: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  holderName: string;

  @IsString()
  @Matches(CARD_EXPIRY_PATTERN, {
    message: CARD_EXPIRY_FORMAT_MESSAGE,
  })
  @ValidateBy({
    name: 'isCardExpiryValid',
    validator: {
      validate: (value: unknown) =>
        typeof value === 'string' && isCardExpiryValid(value),
      defaultMessage: () => CARD_EXPIRY_EXPIRED_MESSAGE,
    },
  })
  expiry: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(CARD_CVV_MAX_LENGTH)
  @ValidateBy({
    name: 'isCvvValid',
    validator: {
      validate: (value: unknown) =>
        typeof value === 'string' && isCvvValid(onlyDigits(value)),
      defaultMessage: () => CARD_CVV_MESSAGE,
    },
  })
  cvv: string;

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
}
