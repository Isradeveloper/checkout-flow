import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import {
  PHONE_E164_SPACED_MESSAGE,
  PHONE_E164_SPACED_PATTERN,
} from '@checkout-flow/validation';
import {
  ToLowerCase,
  Trim,
} from '../../../common/infrastructure/decorators/index.js';

export class PayTransactionDeliveryDto {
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
  @MaxLength(255)
  address: string;

  @IsString()
  @Trim()
  @IsNotEmpty()
  @MaxLength(100)
  city: string;

  @IsOptional()
  @IsString()
  @Trim()
  @MaxLength(100)
  state?: string | null;

  @IsOptional()
  @IsString()
  @Trim()
  @MaxLength(20)
  zip?: string | null;

  @IsOptional()
  @IsString()
  @Trim()
  @MaxLength(100)
  country?: string | null;
}
