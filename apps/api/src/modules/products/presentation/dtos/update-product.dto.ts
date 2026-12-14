import { PartialType } from '@nestjs/mapped-types';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { CreateProductDto } from './create-product.dto.js';

export class UpdateProductBodyDto extends PartialType(CreateProductDto) {
  @ApiPropertyOptional({ example: 'Everyday Carry Tote', maxLength: 255 })
  name?: string;

  @ApiPropertyOptional({
    example: 'A considered carryall in heavyweight organic cotton.',
    maxLength: 1000,
  })
  description?: string;

  @ApiPropertyOptional({ example: 2000000, minimum: 0 })
  price?: number;

  @ApiPropertyOptional({ example: 10, minimum: 0 })
  stock?: number;

  @ApiPropertyOptional({
    type: [String],
    example: ['https://example.com/images/tote.jpg'],
    description: 'Product image URLs. If provided, the array must not be empty.',
  })
  images?: string[];
}
