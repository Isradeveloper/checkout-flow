import {
  HttpException,
  InternalServerErrorException,
} from '@nestjs/common';
import {
  CustomerErrorCode,
  type CustomerError,
} from '../../domain/errors/index.js';

export const mapCustomerErrorToHttp = (
  error: CustomerError,
): HttpException => {
  switch (error.code) {
    case CustomerErrorCode.PERSISTENCE_FAILED:
      return new InternalServerErrorException(error.message);
    default: {
      const exhaustiveCheck: never = error.code;
      return new InternalServerErrorException(
        `Unhandled customer error: ${exhaustiveCheck}`,
      );
    }
  }
};
