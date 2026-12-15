import {
  OrderStatusCode,
  TransactionStatusCode,
  type PaymentProviderCode,
} from '@checkout-flow/catalog';
import type {
  DeliverySnapshot,
  FinalizePaymentCardSnapshot,
  FinalizePaymentCommand,
} from '../../../orders/application/commands/index.js';
import type { PaymentChargeResult } from '../../domain/types/index.js';

export const mapChargeToFinalize = (params: {
  transactionId: number;
  orderId: number;
  paymentProviderCode: PaymentProviderCode;
  charge: PaymentChargeResult;
  delivery: DeliverySnapshot;
  card: FinalizePaymentCardSnapshot;
}): FinalizePaymentCommand => {
  const { charge } = params;
  const base = {
    transactionId: params.transactionId,
    orderId: params.orderId,
    paymentProviderCode: params.paymentProviderCode,
    providerRef: charge.providerRef,
    card: {
      installments: params.card.installments,
      cardLast4: charge.cardLast4 ?? params.card.cardLast4,
      cardExpMonth: charge.cardExpMonth ?? params.card.cardExpMonth,
      cardExpYear: charge.cardExpYear ?? params.card.cardExpYear,
    },
  };

  if (charge.status === TransactionStatusCode.APPROVED) {
    return {
      ...base,
      transactionStatusCode: TransactionStatusCode.APPROVED,
      orderStatusCode: OrderStatusCode.PAID,
      delivery: params.delivery,
    };
  }

  if (charge.status === TransactionStatusCode.DECLINED) {
    return {
      ...base,
      transactionStatusCode: TransactionStatusCode.DECLINED,
      orderStatusCode: OrderStatusCode.FAILED,
    };
  }

  return {
    ...base,
    transactionStatusCode: TransactionStatusCode.ERROR,
    orderStatusCode: OrderStatusCode.FAILED,
  };
};
