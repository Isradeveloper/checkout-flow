import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, ValidateNested } from 'class-validator';
import { CreatePendingOrderCustomerDto } from './create-pending-order-customer.dto.js';
import { CreatePendingOrderItemDto } from './create-pending-order-item.dto.js';

export class CreatePendingOrderDto {
  @ValidateNested()
  @Type(() => CreatePendingOrderCustomerDto)
  customer: CreatePendingOrderCustomerDto;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreatePendingOrderItemDto)
  items: CreatePendingOrderItemDto[];
}
