import { ApiProperty } from '@nestjs/swagger';

export class CustomerResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: '11111111-1111-4111-8111-111111111111', format: 'uuid' })
  uid: string;

  @ApiProperty({ example: 'Ana' })
  firstName: string;

  @ApiProperty({ example: 'Perez' })
  lastName: string;

  @ApiProperty({ example: 'ana@mail.com', format: 'email' })
  email: string;

  @ApiProperty({ example: '+57 3001234567' })
  phone: string;

  @ApiProperty({
    example: 1,
    description:
      'Internal id of the identification type, resolved from identificationTypeCode (CC/CE/NIT/PP) against the catalog.',
  })
  identificationTypeId: number;

  @ApiProperty({ example: '1234567890' })
  identificationNumber: string;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z', format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z', format: 'date-time' })
  updatedAt: Date;
}
