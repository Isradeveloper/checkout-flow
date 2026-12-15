import { describe, expect, it } from 'vitest';
import {
  toDeliveryResponse,
  toOrderDetailResponse,
  toTransactionResponse,
} from './order-detail-response.mapper.js';

const now = new Date('2026-01-01');

const detail = {
  customer: {
    id: 10,
    uid: 'cust-1',
    firstName: 'Ana',
    lastName: 'Perez',
    email: 'ana@mail.com',
    phone: '+573001234567',
    identificationTypeId: 1,
    identificationTypeCode: 'CC',
    identificationTypeName: 'Citizenship card',
    identificationNumber: '123',
    createdAt: now,
    updatedAt: now,
  },
  order: {
    id: 1,
    uid: '11111111-1111-4111-8111-111111111111',
    number: 'ORD-1',
    status: { code: 'PAID' },
    currency: 'COP',
    subtotal: 100_000,
    baseFee: 5_000,
    deliveryFee: 8_000,
    discount: 0,
    tax: 0,
    total: 113_000,
    createdAt: now,
    updatedAt: now,
    items: [
      {
        id: 1,
        uid: 'item-1',
        productUid: 'prod-1',
        productName: 'Tote',
        productSku: 'SKU-1',
        quantity: 2,
        unitPrice: 50_000,
        subtotal: 100_000,
      },
    ],
  },
  payment: {
    id: 5,
    uid: 'pay-1',
    amount: 113_000,
    currency: 'COP',
    createdAt: now,
    updatedAt: now,
    transactions: [
      {
        id: 20,
        uid: 'tx-1',
        status: { code: 'APPROVED' },
        paymentProvider: { code: 'FAKE' },
        providerRef: 'ref-1',
        installments: 3,
        cardLast4: '4242',
        cardExpMonth: 12,
        cardExpYear: 2030,
        createdAt: now,
        updatedAt: now,
      },
    ],
  },
  delivery: {
    id: 7,
    uid: 'del-1',
    firstName: 'Ana',
    lastName: 'Perez',
    email: 'ana@mail.com',
    phone: '+573001234567',
    identificationTypeCode: 'CC',
    identificationNumber: '123',
    address: 'Calle 1',
    city: 'Bogota',
    state: 'Cundinamarca',
    zip: '110111',
    country: 'CO',
    createdAt: now,
    updatedAt: now,
  },
};

describe('order detail mappers', () => {
  it('maps full detail with payment, transactions and delivery', () => {
    const result = toOrderDetailResponse(detail as never);

    expect(result).toMatchObject({
      orderUid: '11111111-1111-4111-8111-111111111111',
      orderNumber: 'ORD-1',
      status: 'PAID',
      customer: expect.objectContaining({ uid: 'cust-1', identificationTypeCode: 'CC' }),
      total: 113_000,
    });
    expect(result.items).toHaveLength(1);
    expect(result.payment?.uid).toBe('pay-1');
    expect(result.payment?.transactions[0]).toMatchObject({
      transactionUid: 'tx-1',
      status: 'APPROVED',
      provider: 'FAKE',
      cardLast4: '4242',
    });
    expect(result.delivery?.city).toBe('Bogota');
  });

  it('maps null payment and delivery', () => {
    const result = toOrderDetailResponse({
      ...detail,
      payment: null,
      delivery: null,
    } as never);

    expect(result.payment).toBeNull();
    expect(result.delivery).toBeNull();
    expect(result).not.toHaveProperty('transactions');
  });

  it('toTransactionResponse only exposes masked card data', () => {
    const result = toTransactionResponse(detail.payment.transactions[0] as never);
    expect(result).not.toHaveProperty('cardNumber');
    expect(result.cardLast4).toBe('4242');
  });

  it('toDeliveryResponse maps all fields', () => {
    const result = toDeliveryResponse(detail.delivery as never);
    expect(result.identificationTypeCode).toBe('CC');
    expect(result.country).toBe('CO');
  });
});
