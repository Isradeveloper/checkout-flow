import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  ProductErrorCode,
  invalidPagination,
  productAlreadyExists,
  productNotFound,
} from '../../domain/errors/product.errors.js';
import { mapProductErrorToHttp } from './map-product-error.js';

describe('mapProductErrorToHttp', () => {
  it('maps NOT_FOUND to 404', () => {
    expect(mapProductErrorToHttp(productNotFound())).toBeInstanceOf(NotFoundException);
  });

  it('maps ALREADY_EXISTS to 409', () => {
    expect(mapProductErrorToHttp(productAlreadyExists())).toBeInstanceOf(ConflictException);
  });

  it('maps INVALID_PAGINATION to 400', () => {
    expect(mapProductErrorToHttp(invalidPagination())).toBeInstanceOf(BadRequestException);
  });

  it('maps unknown codes to 500', () => {
    const error = mapProductErrorToHttp({
      code: 'UNKNOWN' as never,
      message: 'x',
    });
    expect(error).toBeInstanceOf(InternalServerErrorException);
    expect(error.message).toContain('UNKNOWN');
    expect(ProductErrorCode.NOT_FOUND).toBe('PRODUCT_NOT_FOUND');
  });
});
