import { IsInt, IsOptional, IsPositive, Min } from 'class-validator';
import { Type, Transform } from 'class-transformer';

export class ListProductsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  @Transform(({ value }) => value ? Number(value) : 1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  @Transform(({ value }) => value ? Number(value) : 10)
  pageSize?: number;
}