import { Prisma } from '#prisma';
import { describe, expect, it } from 'vitest';
import {
  mapPrismaCustomerToOrderCustomer,
  mapPrismaDeliveryToDomain,
  mapPrismaOrderItemToDomain,
  mapPrismaOrderStatusToDomain,
  mapPrismaOrderToDomain,
  mapPrismaPaymentProviderToDomain,
  mapPrismaPaymentToDomain,
  mapPrismaTransactionStatusToDomain,
  mapPrismaTransactionToDomain,
  mapPrismaTransactionWithPaymentToPayable,
} from './order.mapper.js';

const now = new Date('2026-01-01');
const dec = (v: string) => new Prisma.Decimal(v);

const status = { id: 1, code: 'PENDING', name: 'Pending', badgeColor: '#amber', createdAt: now, updatedAt: now };
const provider = { id: 1, code: 'FAKE', name: 'Fake', createdAt: now, updatedAt: now };

describe('order prisma mappers', () => {
  it('maps status and provider', () => {
    expect(mapPrismaOrderStatusToDomain(status as never)).toMatchObject({ code: 'PENDING' });
    expect(mapPrismaTransactionStatusToDomain(status as never)).toMatchObject({ code: 'PENDING' });
    expect(mapPrismaPaymentProviderToDomain(provider as never)).toMatchObject({ code: 'FAKE' });
  });

  it('maps payment with decimal amount, null defaults to 0', () => {
    expect(
      mapPrismaPaymentToDomain({ id: 1, uid: 'pay1', orderId: 2, amount: null, currency: 'COP', idempotencyKey: 'k', requestHash: 'h', createdAt: now, updatedAt: now } as never).amount,
    ).toBe(0);
    expect(
      mapPrismaPaymentToDomain({ id: 1, uid: 'pay1', orderId: 2, amount: dec('2500'), currency: 'COP', idempotencyKey: 'k', requestHash: 'h', createdAt: now, updatedAt: now } as never).amount,
    ).toBe(2500);
  });

  it('maps order item with product uid', () => {
    expect(
      mapPrismaOrderItemToDomain({
        id: 1, uid: 'i1', orderId: 1, productId: 3, product: { uid: 'p-uid' },
        productName: 'Tote', productSku: 'SKU', quantity: 2,
        unitPrice: dec('100'), subtotal: dec('200'), createdAt: now, updatedAt: now,
      } as never),
    ).toMatchObject({ productUid: 'p-uid', unitPrice: 100, subtotal: 200 });
  });

  it('maps transaction with nested status/provider', () => {
    const tx = mapPrismaTransactionToDomain({
      id: 1, uid: 'tx1', paymentId: 1, transactionStatusId: 1, transactionTypeId: 1,
      paymentProviderId: 1, providerRef: 'ref', installments: 3,
      cardLast4: '1234', cardExpMonth: 12, cardExpYear: 2030,
      createdAt: now, updatedAt: now, transactionStatus: status, paymentProvider: provider,
    } as never);
    expect(tx.status.code).toBe('PENDING');
    expect(tx.paymentProvider.code).toBe('FAKE');
    expect(tx.providerRef).toBe('ref');
  });

  it('maps order with decimals null -> 0', () => {
    const order = mapPrismaOrderToDomain({
      id: 1, uid: 'o1', number: 'ORD-1', customerId: 1, orderStatusId: 1,
      subtotal: dec('100'), baseFee: null, deliveryFee: dec('8'), discount: null,
      tax: null, total: dec('108'), currency: 'COP', createdAt: now, updatedAt: now,
      orderStatus: status,
      items: [{
        id: 1, uid: 'i1', orderId: 1, productId: 3, product: { uid: 'p1' },
        productName: 'Tote', productSku: 'S', quantity: 1,
        unitPrice: dec('100'), subtotal: dec('100'), createdAt: now, updatedAt: now,
      }],
    } as never);
    expect(order.baseFee).toBe(0);
    expect(order.total).toBe(108);
    expect(order.items).toHaveLength(1);
    expect(order.status.code).toBe('PENDING');
  });

  it('maps transaction with payment to payable triple', () => {
    const payable = mapPrismaTransactionWithPaymentToPayable({
      id: 1, uid: 'tx1', paymentId: 1, transactionStatusId: 1, transactionTypeId: 1,
      paymentProviderId: 1, providerRef: null, installments: 1,
      cardLast4: null, cardExpMonth: null, cardExpYear: null,
      createdAt: now, updatedAt: now,
      transactionStatus: status, paymentProvider: provider,
      payment: {
        id: 1, uid: 'pay1', orderId: 1, amount: dec('108'), currency: 'COP',
        idempotencyKey: 'k', requestHash: 'h', createdAt: now, updatedAt: now,
        order: {
          id: 1, uid: 'o1', number: 'ORD-1', customerId: 1, orderStatusId: 1,
          subtotal: dec('100'), baseFee: dec('0'), deliveryFee: dec('8'), discount: dec('0'),
          tax: dec('0'), total: dec('108'), currency: 'COP', createdAt: now, updatedAt: now,
          orderStatus: status, items: [],
        },
      },
    } as never);
    expect(payable.order.uid).toBe('o1');
    expect(payable.payment.uid).toBe('pay1');
    expect(payable.transaction.uid).toBe('tx1');
  });

  it('maps customer with identification type to order customer', () => {
    const customer = mapPrismaCustomerToOrderCustomer({
      id: 10, uid: 'c1', firstName: 'Ana', lastName: 'Perez',
      email: 'ana@mail.com', phone: '+573001234567',
      identificationTypeId: 1, identificationNumber: '123',
      createdAt: now, updatedAt: now,
      identificationType: { id: 1, code: 'CC', name: 'Citizenship card', createdAt: now, updatedAt: now },
    } as never);
    expect(customer).toMatchObject({
      uid: 'c1',
      identificationTypeCode: 'CC',
      identificationTypeName: 'Citizenship card',
    });
  });

  it('maps delivery to domain', () => {
    const delivery = mapPrismaDeliveryToDomain({
      id: 7, uid: 'd1', orderId: 1,
      firstName: 'Ana', lastName: 'Perez', email: 'ana@mail.com',
      phone: '+573001234567', identificationTypeCode: 'CC',
      identificationNumber: '123', address: 'Calle 1', city: 'Bogota',
      state: null, zip: null, country: 'CO',
      createdAt: now, updatedAt: now,
    } as never);
    expect(delivery).toMatchObject({ uid: 'd1', city: 'Bogota', state: null });
  });
});
