import { Body, Controller, Post } from '@nestjs/common';
import { unwrapResult } from '../../common/presentation/http/unwrap-result.js';
import { UpsertCustomerUseCase } from '../application/use-cases/index.js';
import { UpsertCustomerDto } from './dtos/index.js';
import { mapCustomerErrorToHttp } from './http/map-customer-error.js';
import { toUpsertCustomerCommand } from './mappers/customer-command.mapper.js';

@Controller('customers')
export class CustomerController {
  constructor(private readonly upsertCustomerUseCase: UpsertCustomerUseCase) {}

  @Post()
  async upsert(@Body() dto: UpsertCustomerDto) {
    const result = await this.upsertCustomerUseCase.execute(
      toUpsertCustomerCommand(dto),
    );
    return unwrapResult(result, mapCustomerErrorToHttp);
  }
}
