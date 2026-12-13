import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { Trim } from '../../../common/infrastructure/decorators/index.js';

export class CreatePendingOrderItemDto {
  @IsUUID()
  productUid: string;

  @IsOptional()
  @IsString()
  @Trim()
  @IsNotEmpty()
  @MaxLength(255)
  productName?: string;

  @IsInt()
  @Min(1)
  quantity: number;

  @IsNumber()
  @Min(0)
  expectedUnitPrice: number;
}
