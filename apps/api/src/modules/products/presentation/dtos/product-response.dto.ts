import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProductImageResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'b1d5b431-8484-4f93-8c0a-f938fdda3eef', format: 'uuid' })
  uid: string;

  @ApiProperty({ example: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7' })
  url: string;

  @ApiProperty({ example: 1 })
  productId: number;

  @ApiProperty({ example: '2026-12-14T16:52:03.215Z', format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ example: '2026-12-14T16:52:03.215Z', format: 'date-time' })
  updatedAt: Date;
}

export class ProductResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: '8edf219f-ddee-4c11-9b52-ad2ffa9eef2f', format: 'uuid' })
  uid: string;

  @ApiProperty({ example: 'BAG-TOTE-001' })
  sku: string;

  @ApiProperty({ example: 'Everyday Carry Tote' })
  name: string;

  @ApiProperty({ example: 'A considered carryall in heavyweight organic cotton.' })
  description: string;

  @ApiProperty({ example: 2000000 })
  price: number;

  @ApiProperty({
    example: 5,
    description: 'Available stock = total stock minus reserved stock (never negative).',
  })
  stock: number;

  @ApiProperty({ example: '2026-12-14T16:52:03.215Z', format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ example: '2026-12-14T16:52:03.215Z', format: 'date-time' })
  updatedAt: Date;

  @ApiPropertyOptional({
    example: null,
    nullable: true,
    format: 'date-time',
  })
  deletedAt: Date | null;

  @ApiProperty({ type: [ProductImageResponseDto] })
  images: ProductImageResponseDto[];
}

export class PaginationMetadataResponseDto {
  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 10 })
  pageSize: number;

  @ApiProperty({ example: 2 })
  totalItems: number;

  @ApiProperty({ example: 1 })
  totalPages: number;
}

export class ListProductsResponseDto {
  @ApiProperty({ type: [ProductResponseDto] })
  items: ProductResponseDto[];

  @ApiProperty({ type: PaginationMetadataResponseDto })
  pagination: PaginationMetadataResponseDto;
}
