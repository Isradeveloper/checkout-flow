import {
  BadRequestException,
  ConflictException,
  HttpException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import {
  ProductErrorCode,
  type ProductError,
} from '../../domain/errors/product.errors.js';

export const mapProductErrorToHttp = (error: ProductError): HttpException => {
  switch (error.code) {
    case ProductErrorCode.NOT_FOUND:
      return new NotFoundException(error.message);
    case ProductErrorCode.ALREADY_EXISTS:
      return new ConflictException(error.message);
    case ProductErrorCode.INVALID_PAGINATION:
      return new BadRequestException(error.message);
    default:
      return new InternalServerErrorException(
        `Unhandled product error: ${(error as never as ProductError).code}`,
      );
  }
  
};
