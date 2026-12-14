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
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Trim } from '../../../common/infrastructure/decorators/index.js';

export class CreatePendingOrderItemDto {
  @ApiProperty({ example: '8edf219f-ddee-4c11-9b52-ad2ffa9eef2f', format: 'uuid' })
  @IsUUID()
  productUid: string;

  @ApiPropertyOptional({ example: 'Everyday Carry Tote', maxLength: 255 })
  @IsOptional()
  @IsString()
  @Trim()
  @IsNotEmpty()
  @MaxLength(255)
  productName?: string;

  @ApiProperty({ example: 1, minimum: 1 })
  @IsInt()
  @Min(1)
  quantity: number;

  @ApiProperty({
    example: 2000000,
    minimum: 0,
    description: "Unit price expected by the client; validated against the product's current price.",
  })
  @IsNumber()
  @Min(0)
  expectedUnitPrice: number;
}
