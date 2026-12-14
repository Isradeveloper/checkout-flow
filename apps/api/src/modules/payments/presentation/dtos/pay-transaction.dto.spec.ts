import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { PayTransactionDto } from './pay-transaction.dto.js';

const delivery = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  phone: '+57 3001234567',
  identificationTypeCode: 'CC',
  identificationNumber: '1234567890',
  address: 'Calle 1',
  city: 'Bogota',
  state: null,
  zip: null,
  country: 'CO',
};

const validatePayload = (payload: Record<string, unknown>) =>
  validate(plainToInstance(PayTransactionDto, payload), {
    whitelist: true,
    forbidNonWhitelisted: true,
  });

describe('PayTransactionDto', () => {
  it('accepts the tokenized payment contract', async () => {
    const errors = await validatePayload({
      cardToken: 'tok_stub_approved',
      installments: 1,
      acceptanceToken: 'acceptance-token',
      acceptPersonalAuth: 'personal-auth-token',
      delivery,
    });

    expect(errors).toEqual([]);
  });

  it('rejects the legacy PAN and CVV contract', async () => {
    const errors = await validatePayload({
      card: {
        number: '4242424242424242',
        holderName: 'Ada Lovelace',
        expiry: '12/30',
        cvv: '123',
        installments: 1,
      },
      delivery,
    });

    expect(errors.some((error) => error.property === 'card')).toBe(
      true,
    );
    expect(
      errors.some((error) => error.property === 'cardToken'),
    ).toBe(true);
  });
});
