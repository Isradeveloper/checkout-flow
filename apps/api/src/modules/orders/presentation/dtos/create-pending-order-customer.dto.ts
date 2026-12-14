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
import { ApiProperty } from '@nestjs/swagger';
import {
  ToLowerCase,
  Trim,
} from '../../../common/infrastructure/decorators/index.js';

const IDENTIFICATION_TYPE_CODES = Object.values(IdentificationTypeCode);

export class CreatePendingOrderCustomerDto {
  @ApiProperty({ example: 'Ana', maxLength: 100 })
  @IsString()
  @Trim()
  @IsNotEmpty()
  @MaxLength(100)
  firstName: string;

  @ApiProperty({ example: 'Perez', maxLength: 100 })
  @IsString()
  @Trim()
  @IsNotEmpty()
  @MaxLength(100)
  lastName: string;

  @ApiProperty({ example: 'ana@mail.com', maxLength: 255, format: 'email' })
  @IsString()
  @Trim()
  @ToLowerCase()
  @IsEmail()
  @MaxLength(255)
  email: string;

  @ApiProperty({
    example: '+57 3001234567',
    maxLength: 30,
    description: 'Phone number in E.164 format with spaces (e.g. +57 3001234567).',
  })
  @IsString()
  @Trim()
  @IsNotEmpty()
  @Matches(PHONE_E164_SPACED_PATTERN, {
    message: PHONE_E164_SPACED_MESSAGE,
  })
  @MaxLength(30)
  phone: string;

  @ApiProperty({
    enum: IDENTIFICATION_TYPE_CODES,
    example: 'CC',
    description: 'CC: Colombian national ID (Cedula de Ciudadania), CE: foreigner ID (Cedula de Extranjeria), NIT: tax ID, PP: passport.',
  })
  @IsString()
  @Trim()
  @IsNotEmpty()
  @IsIn(IDENTIFICATION_TYPE_CODES, {
    message: `identificationTypeCode must be one of: ${IDENTIFICATION_TYPE_CODES.join(', ')}`,
  })
  identificationTypeCode: string;

  @ApiProperty({ example: '1234567890', maxLength: 50 })
  @IsString()
  @Trim()
  @IsNotEmpty()
  @MaxLength(50)
  identificationNumber: string;
}
