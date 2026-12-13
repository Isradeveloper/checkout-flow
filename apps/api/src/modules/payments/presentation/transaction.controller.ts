import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { unwrapResult } from '../../common/presentation/http/unwrap-result.js';
import { PayTransactionUseCase } from '../application/use-cases/index.js';
import { PayTransactionDto } from './dtos/index.js';
import { mapPayErrorToHttp } from './http/map-payment-error.js';
import {
  toPayTransactionCommand,
  toPayTransactionResponse,
} from './mappers/pay-transaction.mapper.js';

@Controller('transactions')
export class TransactionController {
  constructor(private readonly payTransactionUseCase: PayTransactionUseCase) {}

  @Post(':uid/pay')
  @HttpCode(HttpStatus.OK)
  async pay(
    @Param('uid', ParseUUIDPipe) uid: string,
    @Body() dto: PayTransactionDto,
  ) {
    const result = await this.payTransactionUseCase.execute(
      toPayTransactionCommand(uid, dto),
    );
    const paid = unwrapResult(result, mapPayErrorToHttp);
    return toPayTransactionResponse(paid);
  }
}
