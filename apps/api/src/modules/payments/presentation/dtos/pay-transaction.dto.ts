import { Type } from 'class-transformer';
import { ValidateNested } from 'class-validator';
import { PayTransactionCardDto } from './pay-transaction-card.dto.js';

export class PayTransactionDto {
  @ValidateNested()
  @Type(() => PayTransactionCardDto)
  card: PayTransactionCardDto;
}
