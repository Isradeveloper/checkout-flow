import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { PayTransactionDto } from './pay-transaction.dto.js';

const delivery = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  phone: '+573001234567',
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

  it('accepts masked card metadata and rejects invalid shapes', async () => {
    const base = {
      cardToken: 'tok_stub_approved',
      installments: 1,
      acceptanceToken: 'acceptance-token',
      acceptPersonalAuth: 'personal-auth-token',
      delivery,
    };

    const okErrors = await validatePayload({
      ...base,
      cardLast4: '4242',
      cardExpMonth: 12,
      cardExpYear: 2030,
    });
    expect(okErrors).toEqual([]);

    const badLast4 = await validatePayload({ ...base, cardLast4: '123' });
    expect(badLast4.some((error) => error.property === 'cardLast4')).toBe(true);

    const badMonth = await validatePayload({ ...base, cardExpMonth: 13 });
    expect(badMonth.some((error) => error.property === 'cardExpMonth')).toBe(true);

    const badYear = await validatePayload({ ...base, cardExpYear: 1999 });
    expect(badYear.some((error) => error.property === 'cardExpYear')).toBe(true);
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
