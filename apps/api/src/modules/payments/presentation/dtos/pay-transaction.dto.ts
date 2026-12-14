import { Type } from 'class-transformer';
import { ValidateNested } from 'class-validator';
import { PayTransactionCardDto } from './pay-transaction-card.dto.js';
import { PayTransactionDeliveryDto } from './pay-transaction-delivery.dto.js';

export class PayTransactionDto {
  @ValidateNested()
  @Type(() => PayTransactionCardDto)
  card: PayTransactionCardDto;

  @ValidateNested()
  @Type(() => PayTransactionDeliveryDto)
  delivery: PayTransactionDeliveryDto;
}
