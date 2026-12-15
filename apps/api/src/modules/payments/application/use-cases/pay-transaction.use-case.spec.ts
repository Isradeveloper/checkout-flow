import {
  OrderStatusCode,
  PaymentProviderCode,
  TransactionStatusCode,
  STUB_APPROVED_CARD_TOKEN,
  STUB_DECLINED_CARD_TOKEN,
} from '@checkout-flow/catalog';
import { errAsync, okAsync } from 'neverthrow';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  OrderErrorCode,
  orderPersistenceFailed,
  transactionNotFound,
  transactionNotPayable,
} from '../../../orders/domain/errors/index.js';
import type { Order } from '../../../orders/domain/entities/order.entity.js';
import type { Transaction } from '../../../orders/domain/entities/transaction.entity.js';
import { OrderRepositoryPort } from '../../../orders/application/ports/persistence/order.repository.port.js';
import { PaymentErrorCode } from '../../domain/errors/index.js';
import { PaymentGatewayPort } from '../ports/payment/payment-gateway.port.js';
import {
  PaymentGatewayMode,
  type PaymentConfig,
} from '../../../../config/payment.config.js';
import { PayTransactionUseCase } from './pay-transaction.use-case.js';

const stubPaymentConfig: PaymentConfig = {
  requestedMode: PaymentGatewayMode.STUB,
  mode: PaymentGatewayMode.STUB,
  externalGateway: null,
  fallbackReason: null,
};

class FakeOrderRepository extends OrderRepositoryPort {
  releaseExpiredReservations = vi.fn();
  createPending = vi.fn();
  findTransactionForPayment = vi.fn();
  claimPaymentAttempt = vi.fn();
  releasePaymentAttempt = vi.fn();
  saveProviderRefWhileProcessing = vi.fn();
  finalizePayment = vi.fn();
  findDetailByUid = vi.fn();
  findTransactionDetailByUid = vi.fn();
  findPaid = vi.fn();
}

class FakePaymentGateway extends PaymentGatewayPort {
  charge = vi.fn();
}

const pendingOrder: Order = {
  id: 1,
  uid: 'order-uid',
  number: 'ORD-1',
  customerId: 10,
  orderStatusId: 1,
  subtotal: 100_000,
  baseFee: 5_000,
  deliveryFee: 8_000,
  discount: 0,
  tax: 0,
  total: 113_000,
  currency: 'COP',
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
  status: {
    id: 1,
    code: OrderStatusCode.PENDING,
    name: 'Pending',
    badgeColor: 'bg-amber-500',
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
  },
  items: [],
};

const payablePayment = {
  id: 5,
  uid: '55555555-5555-5555-5555-555555555555',
  orderId: 1,
  amount: 113_000,
  currency: 'COP',
  idempotencyKey: 'idem-1',
  requestHash: 'hash-1',
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
};

const processingTransaction: Transaction = {
  id: 20,
  uid: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  paymentId: 5,
  transactionStatusId: 1,
  transactionTypeId: 1,
  paymentProviderId: 1,
  providerRef: null,
  installments: 1,
  cardLast4: null,
  cardExpMonth: null,
  cardExpYear: null,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
  status: {
    id: 2,
    code: TransactionStatusCode.PROCESSING,
    name: 'Processing',
    badgeColor: 'bg-blue-500',
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
  },
  paymentProvider: {
    id: 1,
    code: 'FAKE',
    name: 'ExternalGateway',
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
  },
};

const validPayment = {
  cardToken: STUB_APPROVED_CARD_TOKEN,
  installments: 1,
  acceptanceToken: 'acceptance-token',
  acceptPersonalAuth: 'personal-auth-token',
};

const expectedCardMeta = {
  installments: 1,
  cardLast4: null,
  cardExpMonth: null,
  cardExpYear: null,
};

const validDelivery = {
  firstName: 'Ana',
  lastName: 'Perez',
  email: 'ana@example.com',
  phone: '+573001234567',
  identificationTypeCode: 'CC',
  identificationNumber: '1234567890',
  address: 'Calle 1 #2-3',
  city: 'Bogota',
  state: 'Cundinamarca',
  zip: '110111',
  country: 'CO',
};

describe('PayTransactionUseCase', () => {
  let orderRepository: FakeOrderRepository;
  let paymentGateway: FakePaymentGateway;
  let useCase: PayTransactionUseCase;

  beforeEach(() => {
    orderRepository = new FakeOrderRepository();
    paymentGateway = new FakePaymentGateway();
    useCase = new PayTransactionUseCase(
      orderRepository,
      paymentGateway,
      stubPaymentConfig,
    );
    orderRepository.releasePaymentAttempt.mockReturnValue(
      okAsync(undefined),
    );
    orderRepository.saveProviderRefWhileProcessing.mockReturnValue(
      okAsync(undefined),
    );
  });

  it('claims before charge and finalizes an approved payment', async () => {
    orderRepository.claimPaymentAttempt.mockReturnValue(
      okAsync({
        outcome: 'claimed',
        payable: {
          order: pendingOrder,
          payment: payablePayment,
          transaction: processingTransaction,
        },
      }),
    );
    paymentGateway.charge.mockReturnValue(
      okAsync({
        status: TransactionStatusCode.APPROVED,
        providerRef: 'stub_ref',
        message: 'ok',
      }),
    );
    orderRepository.finalizePayment.mockReturnValue(
      okAsync({
        order: {
          ...pendingOrder,
          status: {
            ...pendingOrder.status,
            code: OrderStatusCode.PAID,
          },
        },
        transaction: {
          ...processingTransaction,
          providerRef: 'stub_ref',
          status: {
            ...processingTransaction.status,
            code: TransactionStatusCode.APPROVED,
          },
        },
        replayed: false,
      }),
    );

    const result = await useCase.execute({
      transactionUid: processingTransaction.uid,
      ...validPayment,
      delivery: validDelivery,
    });

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.replayed).toBe(false);
      expect(result.value.transaction.status.code).toBe(
        TransactionStatusCode.APPROVED,
      );
    }
    expect(orderRepository.claimPaymentAttempt).toHaveBeenCalledWith(
      processingTransaction.uid,
    );
    expect(paymentGateway.charge).toHaveBeenCalledOnce();
    expect(paymentGateway.charge).toHaveBeenCalledWith({
      reference: processingTransaction.uid,
      existingProviderRef: null,
      amount: payablePayment.amount,
      currency: payablePayment.currency,
      cardToken: STUB_APPROVED_CARD_TOKEN,
      installments: 1,
      acceptanceToken: 'acceptance-token',
      acceptPersonalAuth: 'personal-auth-token',
      customerEmail: validDelivery.email,
    });
    expect(orderRepository.saveProviderRefWhileProcessing).toHaveBeenCalledWith(
      processingTransaction.id,
      'stub_ref',
    );
    expect(orderRepository.finalizePayment).toHaveBeenCalledWith({
      transactionId: processingTransaction.id,
      orderId: pendingOrder.id,
      paymentProviderCode: PaymentProviderCode.FAKE,
      providerRef: 'stub_ref',
      transactionStatusCode: TransactionStatusCode.APPROVED,
      orderStatusCode: OrderStatusCode.PAID,
      delivery: validDelivery,
      card: expectedCardMeta,
    });
  });

  it('finalizes a declined payment without treating it as a Result error', async () => {
    orderRepository.claimPaymentAttempt.mockReturnValue(
      okAsync({
        outcome: 'claimed',
        payable: {
          order: pendingOrder,
          payment: payablePayment,
          transaction: processingTransaction,
        },
      }),
    );
    paymentGateway.charge.mockReturnValue(
      okAsync({
        status: TransactionStatusCode.DECLINED,
        providerRef: 'stub_declined',
        message: 'declined',
      }),
    );
    orderRepository.finalizePayment.mockReturnValue(
      okAsync({
        order: {
          ...pendingOrder,
          status: {
            ...pendingOrder.status,
            code: OrderStatusCode.FAILED,
          },
        },
        transaction: {
          ...processingTransaction,
          providerRef: 'stub_declined',
          status: {
            ...processingTransaction.status,
            code: TransactionStatusCode.DECLINED,
          },
        },
        replayed: false,
      }),
    );

    const result = await useCase.execute({
      transactionUid: processingTransaction.uid,
      ...validPayment,
      cardToken: STUB_DECLINED_CARD_TOKEN,
      delivery: validDelivery,
    });

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.transaction.status.code).toBe(
        TransactionStatusCode.DECLINED,
      );
    }
    expect(orderRepository.finalizePayment).toHaveBeenCalledWith({
      transactionId: processingTransaction.id,
      orderId: pendingOrder.id,
      paymentProviderCode: PaymentProviderCode.FAKE,
      providerRef: 'stub_declined',
      transactionStatusCode: TransactionStatusCode.DECLINED,
      orderStatusCode: OrderStatusCode.FAILED,
      card: expectedCardMeta,
    });
  });

  it('replays without charging when claim returns a terminal outcome', async () => {
    const approved = {
      ...processingTransaction,
      status: {
        ...processingTransaction.status,
        code: TransactionStatusCode.APPROVED,
      },
    };
    orderRepository.claimPaymentAttempt.mockReturnValue(
      okAsync({
        outcome: 'replayed',
        response: {
          order: pendingOrder,
          transaction: approved,
          replayed: true,
        },
      }),
    );

    const result = await useCase.execute({
      transactionUid: approved.uid,
      ...validPayment,
      delivery: validDelivery,
    });

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value.replayed).toBe(true);
    }
    expect(paymentGateway.charge).not.toHaveBeenCalled();
    expect(orderRepository.finalizePayment).not.toHaveBeenCalled();
  });

  it('returns TRANSACTION_NOT_FOUND when uid is unknown', async () => {
    orderRepository.claimPaymentAttempt.mockReturnValue(
      errAsync(transactionNotFound()),
    );

    const result = await useCase.execute({
      transactionUid: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
      ...validPayment,
      delivery: validDelivery,
    });

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.code).toBe(
        OrderErrorCode.TRANSACTION_NOT_FOUND,
      );
    }
  });

  it('rejects an invalid card token and releases the claim', async () => {
    orderRepository.claimPaymentAttempt.mockReturnValue(
      okAsync({
        outcome: 'claimed',
        payable: {
          order: pendingOrder,
          payment: payablePayment,
          transaction: processingTransaction,
        },
      }),
    );

    const result = await useCase.execute({
      transactionUid: processingTransaction.uid,
      ...validPayment,
      cardToken: 'not-a-token',
      delivery: validDelivery,
    });

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.code).toBe(PaymentErrorCode.CARD_INVALID);
    }
    expect(paymentGateway.charge).not.toHaveBeenCalled();
    expect(
      orderRepository.releasePaymentAttempt,
    ).toHaveBeenCalledWith(processingTransaction.id);
  });

  it('rejects when claim finds the transaction not payable', async () => {
    orderRepository.claimPaymentAttempt.mockReturnValue(
      errAsync(transactionNotPayable()),
    );

    const result = await useCase.execute({
      transactionUid: processingTransaction.uid,
      ...validPayment,
      delivery: validDelivery,
    });

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.code).toBe(
        OrderErrorCode.TRANSACTION_NOT_PAYABLE,
      );
    }
    expect(paymentGateway.charge).not.toHaveBeenCalled();
  });

  it('releases the claim when the gateway fails', async () => {
    orderRepository.claimPaymentAttempt.mockReturnValue(
      okAsync({
        outcome: 'claimed',
        payable: {
          order: pendingOrder,
          payment: payablePayment,
          transaction: processingTransaction,
        },
      }),
    );
    paymentGateway.charge.mockReturnValue(
      errAsync({
        code: PaymentErrorCode.PAYMENT_GATEWAY_FAILED,
        message: 'Payment gateway failed unexpectedly',
      }),
    );

    const result = await useCase.execute({
      transactionUid: processingTransaction.uid,
      ...validPayment,
      delivery: validDelivery,
    });

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.code).toBe(
        PaymentErrorCode.PAYMENT_GATEWAY_FAILED,
      );
    }
    expect(
      orderRepository.releasePaymentAttempt,
    ).toHaveBeenCalledWith(processingTransaction.id);
    expect(orderRepository.finalizePayment).not.toHaveBeenCalled();
  });

  it('propagates finalize persistence failures', async () => {
    orderRepository.claimPaymentAttempt.mockReturnValue(
      okAsync({
        outcome: 'claimed',
        payable: {
          order: pendingOrder,
          payment: payablePayment,
          transaction: processingTransaction,
        },
      }),
    );
    paymentGateway.charge.mockReturnValue(
      okAsync({
        status: TransactionStatusCode.APPROVED,
        providerRef: 'stub_ref',
        message: 'ok',
      }),
    );
    orderRepository.finalizePayment.mockReturnValue(
      errAsync(orderPersistenceFailed()),
    );

    const result = await useCase.execute({
      transactionUid: processingTransaction.uid,
      ...validPayment,
      delivery: validDelivery,
    });

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.code).toBe(
        OrderErrorCode.PERSISTENCE_FAILED,
      );
    }
  });
});
