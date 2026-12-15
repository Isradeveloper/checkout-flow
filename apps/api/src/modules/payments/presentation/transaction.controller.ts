import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  getSchemaPath,
} from '@nestjs/swagger';
import {
  DomainCodedErrorResponseDto,
  NestErrorResponseDto,
  ValidationErrorResponseDto,
} from '../../common/presentation/http/dtos/error-response.dto.js';
import { unwrapResult } from '../../common/presentation/http/unwrap-result.js';
import {
  FindTransactionDetailByUidUseCase,
  PayTransactionUseCase,
} from '../application/use-cases/index.js';
import { PayTransactionDto } from './dtos/index.js';
import { PayTransactionResponseDto } from './dtos/pay-transaction-response.dto.js';
import { TransactionDetailResponseDto } from './dtos/transaction-detail-response.dto.js';
import { mapFindTransactionDetailErrorToHttp } from './http/map-find-transaction-detail-error.js';
import { mapPayErrorToHttp } from './http/map-payment-error.js';
import {
  toPayTransactionCommand,
  toPayTransactionResponse,
} from './mappers/pay-transaction.mapper.js';
import { toTransactionDetailResponse } from './mappers/transaction-detail-response.mapper.js';

@ApiTags('Payments')
@Controller('transactions')
export class TransactionController {
  constructor(
    private readonly payTransactionUseCase: PayTransactionUseCase,
    private readonly findTransactionDetailByUidUseCase: FindTransactionDetailByUidUseCase,
  ) {}

  @Get(':uid')
  @ApiOperation({
    summary: 'Get transaction detail by UID',
    description:
      'Returns the transaction with its payment and linked order, so callers can verify status, provider reference and masked card data.',
  })
  @ApiParam({
    name: 'uid',
    format: 'uuid',
    description: 'UID of the transaction to fetch.',
  })
  @ApiOkResponse({ type: TransactionDetailResponseDto })
  @ApiBadRequestResponse({ type: NestErrorResponseDto })
  @ApiNotFoundResponse({ type: DomainCodedErrorResponseDto })
  async findByUid(@Param('uid', ParseUUIDPipe) uid: string) {
    const result = await this.findTransactionDetailByUidUseCase.execute(uid);
    return toTransactionDetailResponse(
      unwrapResult(result, mapFindTransactionDetailErrorToHttp),
    );
  }

  @Post(':uid/pay')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Pay a transaction',
    description:
      'Charges the order linked to the transaction created by POST /orders. ' +
      'If the transaction was already paid, returns the same result with replayed=true.',
  })
  @ApiParam({
    name: 'uid',
    format: 'uuid',
    description: 'UID of the transaction to pay.',
  })
  @ApiOkResponse({ description: 'Payment processed.', type: PayTransactionResponseDto })
  @ApiBadRequestResponse({
    content: {
      'application/json': {
        schema: {
          oneOf: [
            { $ref: getSchemaPath(NestErrorResponseDto) },
            { $ref: getSchemaPath(ValidationErrorResponseDto) },
            { $ref: getSchemaPath(DomainCodedErrorResponseDto) },
          ],
        },
        examples: {
          invalidUuid: {
            summary: 'Invalid :uid',
            value: {
              message: 'Validation failed (uuid is expected)',
              error: 'Bad Request',
              statusCode: 400,
            },
          },
          invalidBody: {
            summary: 'Invalid body',
            value: {
              message: ['cardToken must be a valid provider card token'],
              error: 'Bad Request',
              statusCode: 400,
            },
          },
          cardInvalid: {
            summary: 'CARD_INVALID',
            value: {
              message: 'Card details are invalid',
              code: 'CARD_INVALID',
            },
          },
        },
      },
    },
  })
  @ApiConflictResponse({
    type: DomainCodedErrorResponseDto,
  })
  @ApiNotFoundResponse({
    type: DomainCodedErrorResponseDto,
  })
  @ApiInternalServerErrorResponse({
    type: DomainCodedErrorResponseDto,
  })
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
