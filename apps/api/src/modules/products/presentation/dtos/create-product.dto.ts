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
import { Trim } from '../../../common/infrastructure/decorators/trim.decorator.js';

export class CreateProductDto {
  @IsString()
  @Trim()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @IsString()
  @Trim()
  @IsNotEmpty()
  @MaxLength(1000)
  description: string;

  @IsNumber()
  @IsNotEmpty()
  @Min(0)
  price: number;

  @IsNumber()
  @IsNotEmpty()
  @Min(0)
  stock: number;

  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsUrl({ require_tld: false }, { each: true })
  images: string[];
}
