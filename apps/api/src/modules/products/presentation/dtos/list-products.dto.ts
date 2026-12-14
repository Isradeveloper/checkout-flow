import { IsInt, IsOptional, IsPositive } from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class ListProductsDto {
  @ApiPropertyOptional({
    example: 1,
    default: 1,
    minimum: 1,
    description:
      'Page number 1 by default.',
    
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  @Transform(({ value }) => value ? Number(value) : 1)
  page?: number;

  @ApiPropertyOptional({
    example: 10,
    default: 10,
    minimum: 1,
    description:
      'Items per page. 10 by default.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  @Transform(({ value }) => value ? Number(value) : 10)
  pageSize?: number;
}