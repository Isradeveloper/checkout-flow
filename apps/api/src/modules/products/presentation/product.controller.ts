import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { unwrapResult } from '../../common/presentation/http/unwrap-result.js';
import {
  CreateProductUseCase,
  DeleteProductUseCase,
  FindAllProductsUseCase,
  FindProductByUidUseCase,
  UpdateProductUseCase,
} from '../application/use-cases/index.js';
import { CreateProductDto, UpdateProductBodyDto } from './dtos/index.js';
import { mapProductErrorToHttp } from './http/map-product-error.js';
import {
  toCreateProductCommand,
  toUpdateProductCommand,
} from './mappers/product-command.mapper.js';
import { toProductResponse } from './mappers/product-response.mapper.js';

@Controller('products')
export class ProductController {
  constructor(
    private readonly createProductUseCase: CreateProductUseCase,
    private readonly findAllProductsUseCase: FindAllProductsUseCase,
    private readonly findProductByUidUseCase: FindProductByUidUseCase,
    private readonly updateProductUseCase: UpdateProductUseCase,
    private readonly deleteProductUseCase: DeleteProductUseCase,
  ) {}

  @Get()
  async findAll() {
    const result = await this.findAllProductsUseCase.execute();
    const products = unwrapResult(result, mapProductErrorToHttp);
    return products.map(toProductResponse);
  }

  @Get(':uid')
  async findByUid(@Param('uid', ParseUUIDPipe) uid: string) {
    const result = await this.findProductByUidUseCase.execute(uid);
    return toProductResponse(unwrapResult(result, mapProductErrorToHttp));
  }

  @Post()
  async create(@Body() createProductDto: CreateProductDto) {
    const result = await this.createProductUseCase.execute(
      toCreateProductCommand(createProductDto),
    );
    return toProductResponse(unwrapResult(result, mapProductErrorToHttp));
  }

  @Patch(':uid')
  async update(
    @Param('uid', ParseUUIDPipe) uid: string,
    @Body() updateProductDto: UpdateProductBodyDto,
  ) {
    const result = await this.updateProductUseCase.execute(
      toUpdateProductCommand(uid, updateProductDto),
    );
    return toProductResponse(unwrapResult(result, mapProductErrorToHttp));
  }

  @Delete(':uid')
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(@Param('uid', ParseUUIDPipe) uid: string) {
    const result = await this.deleteProductUseCase.execute(uid);
    unwrapResult(result, mapProductErrorToHttp);
  }
}
