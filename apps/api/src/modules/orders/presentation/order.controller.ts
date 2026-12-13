import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  HttpStatus,
  Post,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { unwrapResult } from '../../common/presentation/http/unwrap-result.js';
import { CreatePendingOrderUseCase } from '../application/use-cases/index.js';
import { CreatePendingOrderDto } from './dtos/index.js';
import { mapOrderErrorToHttp } from './http/map-order-error.js';
import { toCreatePendingOrderCommand } from './mappers/order-command.mapper.js';
import { toCreatePendingOrderResponse } from './mappers/order-response.mapper.js';

@Controller('orders')
export class OrderController {
  constructor(
    private readonly createPendingOrderUseCase: CreatePendingOrderUseCase,
  ) {}

  @Post()
  async createPending(
    @Body() dto: CreatePendingOrderDto,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ) {
    const key = idempotencyKey?.trim();
    if (!key) {
      throw new BadRequestException('Idempotency-Key header is required');
    }

    const result = await this.createPendingOrderUseCase.execute(
      toCreatePendingOrderCommand(dto, key),
    );
    const created = unwrapResult(result, mapOrderErrorToHttp);

    res.status(
      created.replayed ? HttpStatus.OK : HttpStatus.CREATED,
    );

    return toCreatePendingOrderResponse(created);
  }
}
