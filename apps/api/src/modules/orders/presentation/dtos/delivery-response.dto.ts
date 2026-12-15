import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class DeliveryResponseDto {
  @ApiProperty({ example: 7 })
  id: number;

  @ApiProperty({ example: '77777777-7777-4777-8777-777777777777', format: 'uuid' })
  uid: string;

  @ApiProperty({ example: 'Ana' })
  firstName: string;

  @ApiProperty({ example: 'Perez' })
  lastName: string;

  @ApiProperty({ example: 'ana@mail.com', format: 'email' })
  email: string;

  @ApiProperty({ example: '+573001234567' })
  phone: string;

  @ApiProperty({ example: 'CC' })
  identificationTypeCode: string;

  @ApiProperty({ example: '1234567890' })
  identificationNumber: string;

  @ApiProperty({ example: 'Cra 1 # 2-3' })
  address: string;

  @ApiProperty({ example: 'Bogota' })
  city: string;

  @ApiPropertyOptional({ example: 'Cundinamarca', nullable: true })
  state: string | null;

  @ApiPropertyOptional({ example: '110111', nullable: true })
  zip: string | null;

  @ApiPropertyOptional({ example: 'CO', nullable: true })
  country: string | null;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z', format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z', format: 'date-time' })
  updatedAt: Date;
}
