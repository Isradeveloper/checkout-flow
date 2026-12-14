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
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  getSchemaPath,
} from '@nestjs/swagger';
import {
  NestErrorResponseDto,
  ValidationErrorResponseDto,
} from '../../common/presentation/http/dtos/error-response.dto.js';
import { unwrapResult } from '../../common/presentation/http/unwrap-result.js';
import {
  CreateProductUseCase,
  DeleteProductUseCase,
  FindAllProductsUseCase,
  FindProductByUidUseCase,
  UpdateProductUseCase,
} from '../application/use-cases/index.js';
import { CreateProductDto, UpdateProductBodyDto, ListProductsDto } from './dtos/index.js';
import {
  ListProductsResponseDto,
  ProductResponseDto,
} from './dtos/product-response.dto.js';
import { mapProductErrorToHttp } from './http/map-product-error.js';
import {
  toCreateProductCommand,
  toUpdateProductCommand,
} from './mappers/product-command.mapper.js';
import { toProductResponse } from './mappers/product-response.mapper.js';
import { toListProductsCommand } from './mappers/product-command.mapper.js';

const PRODUCT_UID_PARAM = {
  name: 'uid',
  format: 'uuid',
  description: 'Product UID.',
} as const;

@ApiTags('Products')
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
  @ApiOperation({ summary: 'List products (paginated)' })
  @ApiOkResponse({
    description: 'Page of products with pagination metadata.',
    type: ListProductsResponseDto,
  })
  @ApiBadRequestResponse({
    type: ValidationErrorResponseDto,
  })
  async findAll(@Query() query: ListProductsDto) {
    const command = toListProductsCommand(query);
    const result = await this.findAllProductsUseCase.execute(command);
    const paginatedResult = unwrapResult(result, mapProductErrorToHttp);
    return {
      items: paginatedResult.items.map(toProductResponse),
      pagination: paginatedResult.pagination,
    };
  }

  @Get(':uid')
  @ApiOperation({ summary: 'Get a product by UID' })
  @ApiParam(PRODUCT_UID_PARAM)
  @ApiOkResponse({ description: 'Product found.', type: ProductResponseDto })
  @ApiBadRequestResponse({
    type: NestErrorResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Product not found.', type: NestErrorResponseDto })
  async findByUid(@Param('uid', ParseUUIDPipe) uid: string) {
    const result = await this.findProductByUidUseCase.execute(uid);
    return toProductResponse(unwrapResult(result, mapProductErrorToHttp));
  }

  @Post()
  @ApiOperation({ summary: 'Create a product' })
  @ApiCreatedResponse({ description: 'Product created.', type: ProductResponseDto })
  @ApiBadRequestResponse({
    type: ValidationErrorResponseDto,
  })
  @ApiConflictResponse({
    type: NestErrorResponseDto,
  })
  async create(@Body() createProductDto: CreateProductDto) {
    const result = await this.createProductUseCase.execute(
      toCreateProductCommand(createProductDto),
    );
    return toProductResponse(unwrapResult(result, mapProductErrorToHttp));
  }

  @Patch(':uid')
  @ApiOperation({ summary: 'Partially update a product' })
  @ApiParam(PRODUCT_UID_PARAM)
  @ApiOkResponse({ description: 'Product updated.', type: ProductResponseDto })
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
              message: ['price must not be less than 0'],
              error: 'Bad Request',
              statusCode: 400,
            },
          },
        },
      },
    },
  })
  @ApiNotFoundResponse({ description: 'Product not found.', type: NestErrorResponseDto })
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
  @ApiOperation({ summary: 'Delete a product (soft delete)' })
  @ApiParam(PRODUCT_UID_PARAM)
  @ApiNoContentResponse({ description: 'Product deleted; no response body.' })
  @ApiBadRequestResponse({
    type: NestErrorResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Product not found.', type: NestErrorResponseDto })
  async delete(@Param('uid', ParseUUIDPipe) uid: string) {
    const result = await this.deleteProductUseCase.execute(uid);
    unwrapResult(result, mapProductErrorToHttp);
  }
}
