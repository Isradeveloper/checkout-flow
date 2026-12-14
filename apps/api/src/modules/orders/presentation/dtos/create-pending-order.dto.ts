import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, ValidateNested } from 'class-validator';
import { CreatePendingOrderCustomerDto } from './create-pending-order-customer.dto.js';
import { CreatePendingOrderItemDto } from './create-pending-order-item.dto.js';

export class CreatePendingOrderDto {
  @ApiProperty({ type: CreatePendingOrderCustomerDto })
  @ValidateNested()
  @Type(() => CreatePendingOrderCustomerDto)
  customer: CreatePendingOrderCustomerDto;

  @ApiProperty({
    type: [CreatePendingOrderItemDto],
    minItems: 1,
    description: 'Cart items. Must contain at least 1 element.',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreatePendingOrderItemDto)
  items: CreatePendingOrderItemDto[];
}
