import {
  IsEmail,
  IsNotEmpty,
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
}
