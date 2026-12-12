import {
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
    default: {
      const exhaustiveCheck: never = error.code;
      return new InternalServerErrorException(
        `Unhandled product error: ${exhaustiveCheck}`,
      );
    }
  }
};
