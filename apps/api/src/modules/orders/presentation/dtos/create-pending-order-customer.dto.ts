import { IdentificationTypeCode } from '@checkout-flow/catalog';
import {
  PHONE_E164_SPACED_MESSAGE,
  PHONE_E164_SPACED_PATTERN,
} from '@checkout-flow/validation';
import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import {
  ToLowerCase,
  Trim,
} from '../../../common/infrastructure/decorators/index.js';

const IDENTIFICATION_TYPE_CODES = Object.values(IdentificationTypeCode);

export class CreatePendingOrderCustomerDto {
  @IsString()
  @Trim()
  @IsNotEmpty()
  @MaxLength(100)
  firstName: string;

  @IsString()
  @Trim()
  @IsNotEmpty()
  @MaxLength(100)
  lastName: string;

  @IsString()
  @Trim()
  @ToLowerCase()
  @IsEmail()
  @MaxLength(255)
  email: string;

  @IsString()
  @Trim()
  @IsNotEmpty()
  @Matches(PHONE_E164_SPACED_PATTERN, {
    message: PHONE_E164_SPACED_MESSAGE,
  })
  @MaxLength(30)
  phone: string;

  @IsString()
  @Trim()
  @IsNotEmpty()
  @IsIn(IDENTIFICATION_TYPE_CODES, {
    message: `identificationTypeCode must be one of: ${IDENTIFICATION_TYPE_CODES.join(', ')}`,
  })
  identificationTypeCode: string;

  @IsString()
  @Trim()
  @IsNotEmpty()
  @MaxLength(50)
  identificationNumber: string;
}
