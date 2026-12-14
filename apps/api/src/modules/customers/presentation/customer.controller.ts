import { Body, Controller, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiInternalServerErrorResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  NestErrorResponseDto,
  ValidationErrorResponseDto,
} from '../../common/presentation/http/dtos/error-response.dto.js';
import { unwrapResult } from '../../common/presentation/http/unwrap-result.js';
import { UpsertCustomerUseCase } from '../application/use-cases/index.js';
import { UpsertCustomerDto } from './dtos/index.js';
import { CustomerResponseDto } from './dtos/customer-response.dto.js';
import { mapCustomerErrorToHttp } from './http/map-customer-error.js';
import { toUpsertCustomerCommand } from './mappers/customer-command.mapper.js';

@ApiTags('Customers')
@Controller('customers')
export class CustomerController {
  constructor(private readonly upsertCustomerUseCase: UpsertCustomerUseCase) {}

  @Post()
  @ApiOperation({
    summary: 'Create or update a customer (upsert by identification)',
  })
  @ApiCreatedResponse({ description: 'Customer created/updated.', type: CustomerResponseDto })
  @ApiBadRequestResponse({
    description: 'Invalid body according to UpsertCustomerDto rules. Body uses ValidationErrorResponseDto (message is an array).',
    type: ValidationErrorResponseDto,
  })
  @ApiInternalServerErrorResponse({
    description: 'Persistence failure (message-only Nest body).',
    type: NestErrorResponseDto,
  })
  async upsert(@Body() dto: UpsertCustomerDto) {
    const result = await this.upsertCustomerUseCase.execute(
      toUpsertCustomerCommand(dto),
    );
    return unwrapResult(result, mapCustomerErrorToHttp);
  }
}
