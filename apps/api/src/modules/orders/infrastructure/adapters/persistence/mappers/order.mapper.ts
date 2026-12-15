import type {
  Customer as PrismaCustomer,
  Delivery as PrismaDelivery,
  IdentificationType as PrismaIdentificationType,
  Order as PrismaOrder,
  OrderItem as PrismaOrderItem,
  OrderStatus as PrismaOrderStatus,
  Payment as PrismaPayment,
  PaymentProvider as PrismaPaymentProvider,
  Transaction as PrismaTransaction,
  TransactionStatus as PrismaTransactionStatus,
} from '#prisma';
import { parseDecimalToNumber } from '../../../../../common/infrastructure/utils/parsers.util.js';
import {
  Delivery,
  Order,
  OrderCustomer,
  OrderItem,
  OrderStatus,
  Payment,
  PaymentProvider,
  Transaction,
  TransactionStatus,
} from '../../../../domain/entities/index.js';

type PrismaOrderItemWithProduct = PrismaOrderItem & {
  product: { uid: string };
};

type PrismaTransactionWithRelations = PrismaTransaction & {
  transactionStatus: PrismaTransactionStatus;
  paymentProvider: PrismaPaymentProvider;
};

type PrismaPaymentWithTransactions = PrismaPayment & {
  transactions: PrismaTransactionWithRelations[];
};

export type PrismaTransactionWithPayment = PrismaTransactionWithRelations & {
  payment: PrismaPayment & {
    order: PrismaOrderWithRelations;
  };
};

type PrismaOrderWithRelations = PrismaOrder & {
  orderStatus: PrismaOrderStatus;
  items: PrismaOrderItemWithProduct[];
};

export const mapPrismaOrderStatusToDomain = (
  status: PrismaOrderStatus,
): OrderStatus => ({
  id: status.id,
  code: status.code,
  name: status.name,
  badgeColor: status.badgeColor,
  createdAt: status.createdAt,
  updatedAt: status.updatedAt,
});

export const mapPrismaTransactionStatusToDomain = (
  status: PrismaTransactionStatus,
): TransactionStatus => ({
  id: status.id,
  code: status.code,
  name: status.name,
  badgeColor: status.badgeColor,
  createdAt: status.createdAt,
  updatedAt: status.updatedAt,
});

export const mapPrismaPaymentProviderToDomain = (
  provider: PrismaPaymentProvider,
): PaymentProvider => ({
  id: provider.id,
  code: provider.code,
  name: provider.name,
  createdAt: provider.createdAt,
  updatedAt: provider.updatedAt,
});

export const mapPrismaPaymentToDomain = (payment: PrismaPayment): Payment => ({
  id: payment.id,
  uid: payment.uid,
  orderId: payment.orderId,
  amount: parseDecimalToNumber(payment.amount) ?? 0,
  currency: payment.currency,
  idempotencyKey: payment.idempotencyKey,
  requestHash: payment.requestHash,
  createdAt: payment.createdAt,
  updatedAt: payment.updatedAt,
});

/** Payment with its charge attempts nested (read paths: order detail, paid list). */
export const mapPrismaPaymentWithTransactionsToDomain = (
  payment: PrismaPaymentWithTransactions,
): Payment => ({
  ...mapPrismaPaymentToDomain(payment),
  transactions: payment.transactions.map(mapPrismaTransactionToDomain),
});

export const mapPrismaOrderItemToDomain = (
  item: PrismaOrderItemWithProduct,
): OrderItem => ({
  id: item.id,
  uid: item.uid,
  orderId: item.orderId,
  productId: item.productId,
  productUid: item.product.uid,
  productName: item.productName,
  productSku: item.productSku,
  quantity: item.quantity,
  unitPrice: parseDecimalToNumber(item.unitPrice) ?? 0,
  subtotal: parseDecimalToNumber(item.subtotal) ?? 0,
  createdAt: item.createdAt,
  updatedAt: item.updatedAt,
});

export const mapPrismaTransactionToDomain = (
  transaction: PrismaTransactionWithRelations,
): Transaction => ({
  id: transaction.id,
  uid: transaction.uid,
  paymentId: transaction.paymentId,
  transactionStatusId: transaction.transactionStatusId,
  transactionTypeId: transaction.transactionTypeId,
  paymentProviderId: transaction.paymentProviderId,
  providerRef: transaction.providerRef,
  installments: transaction.installments,
  cardLast4: transaction.cardLast4,
  cardExpMonth: transaction.cardExpMonth,
  cardExpYear: transaction.cardExpYear,
  createdAt: transaction.createdAt,
  updatedAt: transaction.updatedAt,
  status: mapPrismaTransactionStatusToDomain(transaction.transactionStatus),
  paymentProvider: mapPrismaPaymentProviderToDomain(
    transaction.paymentProvider,
  ),
});

export const mapPrismaOrderToDomain = (
  order: PrismaOrderWithRelations,
): Order => ({
  id: order.id,
  uid: order.uid,
  number: order.number,
  customerId: order.customerId,
  orderStatusId: order.orderStatusId,
  subtotal: parseDecimalToNumber(order.subtotal) ?? 0,
  baseFee: parseDecimalToNumber(order.baseFee) ?? 0,
  deliveryFee: parseDecimalToNumber(order.deliveryFee) ?? 0,
  discount: parseDecimalToNumber(order.discount) ?? 0,
  tax: parseDecimalToNumber(order.tax) ?? 0,
  total: parseDecimalToNumber(order.total) ?? 0,
  currency: order.currency,
  createdAt: order.createdAt,
  updatedAt: order.updatedAt,
  status: mapPrismaOrderStatusToDomain(order.orderStatus),
  items: order.items.map(mapPrismaOrderItemToDomain),
});

export const mapPrismaTransactionWithPaymentToPayable = (
  transaction: PrismaTransactionWithPayment,
) => ({
  order: mapPrismaOrderToDomain(transaction.payment.order),
  payment: mapPrismaPaymentToDomain(transaction.payment),
  transaction: mapPrismaTransactionToDomain(transaction),
});

export type PrismaCustomerWithIdentificationType =
  PrismaCustomer & {
    identificationType: PrismaIdentificationType;
  };

export const mapPrismaCustomerToOrderCustomer = (
  customer: PrismaCustomerWithIdentificationType,
): OrderCustomer => ({
  id: customer.id,
  uid: customer.uid,
  firstName: customer.firstName,
  lastName: customer.lastName,
  email: customer.email,
  phone: customer.phone,
  identificationTypeId: customer.identificationTypeId,
  identificationTypeCode: customer.identificationType.code,
  identificationTypeName: customer.identificationType.name,
  identificationNumber: customer.identificationNumber,
  createdAt: customer.createdAt,
  updatedAt: customer.updatedAt,
});

export const mapPrismaDeliveryToDomain = (
  delivery: PrismaDelivery,
): Delivery => ({
  id: delivery.id,
  uid: delivery.uid,
  orderId: delivery.orderId,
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