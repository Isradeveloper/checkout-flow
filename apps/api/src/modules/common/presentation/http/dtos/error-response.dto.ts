import { ApiProperty } from '@nestjs/swagger';

/**
 * Error shapes actually returned by this API.
 *
 * There are THREE distinct shapes in production, and they must not be merged:
 *
 * 1. ValidationPipe (global) -> `ValidationErrorResponseDto`:
 *    `message` is an ARRAY of validation strings.
 *    e.g. { "message": ["items must contain at least 1 elements"], "error": "Bad Request", "statusCode": 400 }
 *
 * 2. Nest HttpException built from a plain string -> `NestErrorResponseDto`:
 *    `message` is a STRING. Covers ParseUUIDPipe failures ("Validation failed (uuid is expected)"),
 *    the missing Idempotency-Key header, product domain errors mapped with
 *    `new XException(error.message)` (404/409/400), order/customer 500s built the same way, and 500s
 *    from the PrismaExceptionFilter.
 *    e.g. { "message": "Product not found", "error": "Not Found", "statusCode": 404 }
 *
 * 3. Domain errors mapped with `new XException({ message, code })` -> `DomainCodedErrorResponseDto`:
 *    ONLY `message` and `code` — no `error`, no `statusCode`. Nest returns the object as-is.
 *    e.g. { "message": "Cart is out of date", "code": "ORDER_ITEMS_INVALID", "issues": [...] }
 *    (the `issues` variant is `OrderItemsInvalidErrorResponseDto`.)
 */

/** Shape 1 — ValidationPipe. `message` is an array. */
export class ValidationErrorResponseDto {
  @ApiProperty({
    type: [String],
    example: ['items must contain at least 1 elements', 'items must be an array'],
    description: 'Validation messages returned by the global ValidationPipe.',
  })
  message: string[];

  @ApiProperty({ example: 'Bad Request' })
  error: string;

  @ApiProperty({ example: 400 })
  statusCode: number;
}

/** Shape 2 — Nest HttpException from a plain string. `message` is a string, no `code`. */
export class NestErrorResponseDto {
  @ApiProperty({ example: 'Product not found' })
  message: string;

  @ApiProperty({ example: 'Not Found' })
  error: string;

  @ApiProperty({ example: 404 })
  statusCode: number;
}

/**
 * Shape 3 — domain error returned as `{ message, code }` only.
 * No `error` / `statusCode` fields are present in the actual body.
 */
export class DomainCodedErrorResponseDto {
  @ApiProperty({ example: 'Transaction was not found' })
  message: string;

  @ApiProperty({
    example: 'TRANSACTION_NOT_FOUND',
    description:
      'Domain error code. Depends on the endpoint: TRANSACTION_NOT_FOUND, TRANSACTION_NOT_PAYABLE, CARD_INVALID, INPUT_VALIDATION_FAILED, PAYMENT_GATEWAY_FAILED (payments); ORDER_IDEMPOTENCY_KEY_REUSED (orders).',
  })
  code: string;
}
