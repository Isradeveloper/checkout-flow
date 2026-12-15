import type { Delivery } from '../../domain/entities/delivery.entity.js';
import type { OrderItem } from '../../domain/entities/order-item.entity.js';
import type { Payment } from '../../domain/entities/payment.entity.js';
import type { Transaction } from '../../domain/entities/transaction.entity.js';
import type { OrderDetailResponse } from '../../domain/responses/index.js';
import { toOrderCustomerResponse } from './order-customer-response.mapper.js';

export const toDeliveryResponse = (delivery: Delivery) => ({
  id: delivery.id,
  uid: delivery.uid,
  firstName: delivery.firstName,
  lastName: delivery.lastName,
  email: delivery.email,
  phone: delivery.phone,
  identificationTypeCode: delivery.identificationTypeCode,
  identificationNumber: delivery.identificationNumber,
  address: delivery.address,
  city: delivery.city,
  state: delivery.state,
  zip: delivery.zip,
  country: delivery.country,
  createdAt: delivery.createdAt,
  updatedAt: delivery.updatedAt,
});

export const toOrderItemResponse = (item: OrderItem) => ({
  id: item.id,
  uid: item.uid,
  productUid: item.productUid,
  productName: item.productName,
  productSku: item.productSku,
  quantity: item.quantity,
  unitPrice: item.unitPrice,
  subtotal: item.subtotal,
});

export const toPaymentResponse = (payment: Payment) => ({
  id: payment.id,
  uid: payment.uid,
  amount: payment.amount,
  currency: payment.currency,
  transactions: (payment.transactions ?? []).map(toTransactionResponse),
  createdAt: payment.createdAt,
  updatedAt: payment.updatedAt,
});

export const toTransactionResponse = (transaction: Transaction) => ({
  id: transaction.id,
  transactionUid: transaction.uid,
  status: transaction.status.code,
  provider: transaction.paymentProvider.code,
  providerRef: transaction.providerRef,
  installments: transaction.installments,
  cardLast4: transaction.cardLast4,
  cardExpMonth: transaction.cardExpMonth,
  cardExpYear: transaction.cardExpYear,
  createdAt: transaction.createdAt,
  updatedAt: transaction.updatedAt,
});

export const toOrderDetailResponse = (detail: OrderDetailResponse) => {
  const { order } = detail;

  return {
    orderUid: order.uid,
    orderNumber: order.number,
    status: order.status.code,
    currency: order.currency,
    subtotal: order.subtotal,
    baseFee: order.baseFee,
    deliveryFee: order.deliveryFee,
    discount: order.discount,
    tax: order.tax,
    total: order.total,
    customer: toOrderCustomerResponse(detail.customer),
    items: order.items.map(toOrderItemResponse),
    payment: detail.payment ? toPaymentResponse(detail.payment) : null,
    delivery: detail.delivery ? toDeliveryResponse(detail.delivery) : null,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
};
