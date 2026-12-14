import {
  OrderStatusCode,
  TransactionStatusCode,
} from '@checkout-flow/catalog';
import type {
  DeliverySnapshot,
  FinalizePaymentCommand,
} from '../../../orders/application/commands/index.js';
import type { PaymentChargeResult } from '../../domain/types/index.js';

export const mapChargeToFinalize = (params: {
  transactionId: number;
  orderId: number;
  charge: PaymentChargeResult;
  delivery: DeliverySnapshot;
}): FinalizePaymentCommand => {
  const { charge } = params;

  if (charge.status === TransactionStatusCode.APPROVED) {
    return {
      transactionId: params.transactionId,
      orderId: params.orderId,
      providerRef: charge.providerRef,
      transactionStatusCode: TransactionStatusCode.APPROVED,
      orderStatusCode: OrderStatusCode.PAID,
      delivery: params.delivery,
    };
  }

  if (charge.status === TransactionStatusCode.DECLINED) {
    return {
      transactionId: params.transactionId,
      orderId: params.orderId,
      providerRef: charge.providerRef,
      transactionStatusCode: TransactionStatusCode.DECLINED,
      orderStatusCode: OrderStatusCode.FAILED,
    };
  }

  return {
    transactionId: params.transactionId,
    orderId: params.orderId,
    providerRef: charge.providerRef,
    transactionStatusCode: TransactionStatusCode.ERROR,
    orderStatusCode: OrderStatusCode.FAILED,
  };
};
