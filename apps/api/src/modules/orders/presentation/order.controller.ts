import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiExtraModels,
  ApiHeader,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  getSchemaPath,
} from '@nestjs/swagger';
import type { Response } from 'express';
import {
  NestErrorResponseDto,
  ValidationErrorResponseDto,
} from '../../common/presentation/http/dtos/error-response.dto.js';
import { unwrapResult } from '../../common/presentation/http/unwrap-result.js';
import {
  CreatePendingOrderUseCase,
  FindOrderDetailByUidUseCase,
  FindPaidOrdersUseCase,
} from '../application/use-cases/index.js';
import { CreatePendingOrderDto, ListOrdersDto } from './dtos/index.js';
import { OrderDetailResponseDto } from './dtos/order-detail-response.dto.js';
import { ListPaidOrdersResponseDto } from './dtos/paid-order-response.dto.js';
import {
  CreatePendingOrderResponseDto,
  IdempotencyKeyReusedErrorResponseDto,
  OrderItemsInvalidErrorResponseDto,
} from './dtos/order-responses.dto.js';
import { mapOrderErrorToHttp } from './http/map-order-error.js';
import { toCreatePendingOrderCommand } from './mappers/order-command.mapper.js';
import { toOrderDetailResponse } from './mappers/order-detail-response.mapper.js';
import {
  toListPaidOrdersCommand,
  toListPaidOrdersResponse,
} from './mappers/paid-order-response.mapper.js';
import { toCreatePendingOrderResponse } from './mappers/order-response.mapper.js';

@ApiTags('Orders')
@Controller('orders')
export class OrderController {
  constructor(
    private readonly createPendingOrderUseCase: CreatePendingOrderUseCase,
    private readonly findOrderDetailByUidUseCase: FindOrderDetailByUidUseCase,
    private readonly findPaidOrdersUseCase: FindPaidOrdersUseCase,
  ) {}

  @Get('paid')
  @ApiOperation({
    summary: 'List paid orders',
    description:
      'Returns every order whose status is PAID (OrderStatusCode.PAID), newest first, paginated like GET /products.',
  })
  @ApiQuery({ name: 'page', required: false, schema: { type: 'integer', minimum: 1, default: 1 } })
  @ApiQuery({ name: 'pageSize', required: false, schema: { type: 'integer', minimum: 1, default: 10, maximum: 50 } })
  @ApiOkResponse({ type: ListPaidOrdersResponseDto })
  @ApiBadRequestResponse({ type: NestErrorResponseDto })
  @ApiInternalServerErrorResponse({ type: NestErrorResponseDto })
  async findPaid(@Query() query: ListOrdersDto) {
    const result = await this.findPaidOrdersUseCase.execute(
      toListPaidOrdersCommand(query),
    );
    return toListPaidOrdersResponse(unwrapResult(result, mapOrderErrorToHttp));
  }

  @Get(':uid')
  @ApiOperation({
    summary: 'Get order detail by UID',
    description:
      'Returns the order with its full customer, items, payment, all transactions and delivery (if already assigned).',
  })
  @ApiParam({ name: 'uid', format: 'uuid', description: 'Order UID.' })
  @ApiOkResponse({ type: OrderDetailResponseDto })
  @ApiBadRequestResponse({ type: NestErrorResponseDto })
  @ApiNotFoundResponse({ type: NestErrorResponseDto })
  async findByUid(@Param('uid', ParseUUIDPipe) uid: string) {
    const result = await this.findOrderDetailByUidUseCase.execute(uid);
    return toOrderDetailResponse(
      unwrapResult(result, mapOrderErrorToHttp),
    );
  }

  @Post()
  @ApiExtraModels(
    NestErrorResponseDto,
    ValidationErrorResponseDto,
    OrderItemsInvalidErrorResponseDto,
    IdempotencyKeyReusedErrorResponseDto,
    CreatePendingOrderResponseDto,
  )
  @ApiOperation({
    summary: 'Create a pending order (checkout)',
    description:
      'Creates the order in PENDING status, reserves stock and creates the payment transaction. ' +
      'Requires the Idempotency-Key header: repeating the same request with the same key returns 200 with the already-created order (replay); ' +
      'using the same key with a different body returns 409 (ORDER_IDEMPOTENCY_KEY_REUSED).',
  })
  @ApiHeader({
    name: 'idempotency-key',
    required: true,
    description: 'Unique idempotency key per checkout attempt.',
    schema: { type: 'string', example: 'checkout-550e8400-e29b-41d4-a716-446655440000' },
  })
  @ApiCreatedResponse({
    description: 'Order created (first time with this Idempotency-Key).',
    type: CreatePendingOrderResponseDto,
  })
  @ApiOkResponse({
    description: 'Replay: the order already existed for this Idempotency-Key.',
    type: CreatePendingOrderResponseDto,
  })
  @ApiBadRequestResponse({
    content: {
      'application/json': {
        schema: {
          oneOf: [
            { $ref: getSchemaPath(NestErrorResponseDto) },
            { $ref: getSchemaPath(ValidationErrorResponseDto) },
          ],
        },
        examples: {
          missingIdempotencyKey: {
            summary: 'Missing Idempotency-Key header',
            value: {
              message: 'Idempotency-Key header is required',
              error: 'Bad Request',
              statusCode: 400,
            },
          },
          invalidBody: {
            summary: 'Invalid body',
            value: {
              message: ['items must contain at least 1 elements', 'items must be an array'],
              error: 'Bad Request',
              statusCode: 400,
            },
          },
        },
      },
    },
  })
  @ApiConflictResponse({
    content: {
      'application/json': {
        schema: {
          oneOf: [
            { $ref: getSchemaPath(OrderItemsInvalidErrorResponseDto) },
            { $ref: getSchemaPath(IdempotencyKeyReusedErrorResponseDto) },
          ],
        },
        examples: {
          itemsInvalid: {
            summary: 'ORDER_ITEMS_INVALID',
            value: {
              message: 'Cart is out of date',
              code: 'ORDER_ITEMS_INVALID',
              issues: [
                {
                  code: 'PRODUCT_NOT_FOUND',
                  productUid: '11111111-1111-4111-8111-111111111111',
                  productName: null,
                  message: 'Product 11111111-1111-4111-8111-111111111111 is no longer available',
                },
              ],
            },
          },
          idempotencyKeyReused: {
            summary: 'ORDER_IDEMPOTENCY_KEY_REUSED',
            value: {
              message: 'Idempotency-Key was already used with a different request',
              code: 'ORDER_IDEMPOTENCY_KEY_REUSED',
            },
          },
        },
      },
    },
  })
  @ApiInternalServerErrorResponse({
    type: NestErrorResponseDto,
  })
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

    res.status(created.replayed ? HttpStatus.OK : HttpStatus.CREATED);

    return toCreatePendingOrderResponse(created);
  }
}
