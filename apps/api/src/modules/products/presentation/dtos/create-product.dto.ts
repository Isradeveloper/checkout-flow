import {
  ArrayNotEmpty,
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Trim } from '../../../common/infrastructure/decorators/index.js';

export class CreateProductDto {
  @ApiProperty({ example: 'Everyday Carry Tote', maxLength: 255 })
  @IsString()
  @Trim()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiProperty({
    example: 'A considered carryall in heavyweight organic cotton.',
    maxLength: 1000,
  })
  @IsString()
  @Trim()
  @IsNotEmpty()
  @MaxLength(1000)
  description: string;

  @ApiProperty({ example: 2000000, minimum: 0 })
  @IsNumber()
  @IsNotEmpty()
  @Min(0)
  price: number;

  @ApiProperty({ example: 10, minimum: 0 })
  @IsNumber()
  @IsNotEmpty()
  @Min(0)
  stock: number;

  @ApiPropertyOptional({
    type: [String],
    example: ['https://example.com/images/tote.jpg'],
    description: 'Product image URLs. If provided, the array must not be empty.',
  })
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsUrl({ require_tld: false }, { each: true })
  images: string[];
}
