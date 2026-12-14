import { InternalServerErrorException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  customerPersistenceFailed,
} from '../../domain/errors/customer.errors.js';
import { mapCustomerErrorToHttp } from './map-customer-error.js';

describe('mapCustomerErrorToHttp', () => {
  it('maps PERSISTENCE_FAILED to 500', () => {
    const error = mapCustomerErrorToHttp(customerPersistenceFailed());
    expect(error).toBeInstanceOf(InternalServerErrorException);
    expect(error.message).toBe('Failed to persist customer');
  });

  it('maps unknown codes to 500 unhandled', () => {
    const error = mapCustomerErrorToHttp({
      code: 'OTHER' as never,
      message: 'x',
    });
    expect(error).toBeInstanceOf(InternalServerErrorException);
    expect(error.message).toContain('OTHER');
  });
});
