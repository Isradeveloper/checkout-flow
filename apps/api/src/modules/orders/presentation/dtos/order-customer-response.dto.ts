import { ApiProperty } from '@nestjs/swagger';

export class OrderCustomerResponseDto {
  @ApiProperty({ example: 10 })
  id: number;

  @ApiProperty({ example: '11111111-1111-4111-8111-111111111111', format: 'uuid' })
  uid: string;

  @ApiProperty({ example: 'Ana' })
  firstName: string;

  @ApiProperty({ example: 'Perez' })
  lastName: string;

  @ApiProperty({ example: 'ana@mail.com', format: 'email' })
  email: string;

  @ApiProperty({ example: '+573001234567' })
  phone: string;

  @ApiProperty({ example: 'CC', description: 'Identification type code (CC/CE/NIT/PP).' })
  identificationTypeCode: string;

  @ApiProperty({ example: 'Citizenship card' })
  identificationTypeName: string;

  @ApiProperty({ example: '1234567890' })
  identificationNumber: string;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z', format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z', format: 'date-time' })
  updatedAt: Date;
}
