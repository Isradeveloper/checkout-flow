import { IdentificationTypeCode } from '@checkout-flow/catalog';
import {
  PHONE_E164_SPACED_MESSAGE,
  PHONE_E164_SPACED_PATTERN,
} from '@checkout-flow/validation';
import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ToLowerCase,
  Trim,
} from '../../../common/infrastructure/decorators/index.js';

const IDENTIFICATION_TYPE_CODES = Object.values(IdentificationTypeCode);

export class PayTransactionDeliveryDto {
  @ApiProperty({ example: 'Ada', maxLength: 100 })
  @IsString()
  @Trim()
  @IsNotEmpty()
  @MaxLength(100)
  firstName: string;

  @ApiProperty({ example: 'Lovelace', maxLength: 100 })
  @IsString()
  @Trim()
  @IsNotEmpty()
  @MaxLength(100)
  lastName: string;

  @ApiProperty({ example: 'ada@example.com', maxLength: 255, format: 'email' })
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

  @ApiProperty({ example: 'Calle 1 # 2-3', maxLength: 255 })
  @IsString()
  @Trim()
  @IsNotEmpty()
  @MaxLength(255)
  address: string;

  @ApiProperty({ example: 'Bogota', maxLength: 100 })
  @IsString()
  @Trim()
  @IsNotEmpty()
  @MaxLength(100)
  city: string;

  @ApiPropertyOptional({
    example: 'Cundinamarca',
    maxLength: 100,
    nullable: true,
    description: 'Department/state. Optional; stored as null when omitted.',
  })
  @IsOptional()
  @IsString()
  @Trim()
  @MaxLength(100)
  state?: string | null;

  @ApiPropertyOptional({
    example: '110111',
    maxLength: 20,
    nullable: true,
    description: 'Postal code. Optional; stored as null when omitted.',
  })
  @IsOptional()
  @IsString()
  @Trim()
  @MaxLength(20)
  zip?: string | null;

  @ApiProperty({
    example: 'CO',
    maxLength: 2,
    description: 'ISO 3166-1 alpha-2 country code.',
  })
  @IsString()
  @Trim()
  @IsNotEmpty()
  @MaxLength(2)
  country: string;
}
