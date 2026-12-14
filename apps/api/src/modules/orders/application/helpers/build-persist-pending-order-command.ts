import { calculateOrderTotals } from '@checkout-flow/catalog';
import type { Product } from '../../../products/domain/entities/product.entity.js';
import { buildRequestHash } from '../../domain/utils/build-request-hash.js';
import type {
  CreatePendingOrderCommand,
  PersistPendingOrderCommand,
} from '../commands/index.js';

type BuildPersistPendingOrderCommandParams = {
  command: CreatePendingOrderCommand;
  productsByUid: Map<string, Product>;
  currency?: string;
};

export const buildPersistPendingOrderCommand = ({
  command,
  productsByUid,
  currency = 'COP',
}: BuildPersistPendingOrderCommandParams): PersistPendingOrderCommand => {
  const lineItems = command.items.map((item) => {
    const product = productsByUid.get(item.productUid)!;
    const unitPrice = product.price;
    const subtotal = unitPrice * item.quantity;

    return {
      productId: product.id,
      productUid: product.uid,
      productName: product.name,
      productSku: product.sku,
      quantity: item.quantity,
      unitPrice,
      subtotal,
    };
  });

  const subtotal = lineItems.reduce((sum, item) => sum + item.subtotal, 0);
  const totals = calculateOrderTotals(subtotal);
  const customer = {
    firstName: command.customer.firstName,
    lastName: command.customer.lastName,
    email: command.customer.email.trim().toLowerCase(),
    phone: command.customer.phone,
    identificationTypeCode: command.customer.identificationTypeCode,
    identificationNumber: command.customer.identificationNumber.trim(),
  };

  return {
    idempotencyKey: command.idempotencyKey,
    requestHash: buildRequestHash({
      customer,
      items: command.items.map((item) => ({
        productUid: item.productUid,
        quantity: item.quantity,
        unitPrice: item.expectedUnitPrice,
      })),
    }),
    customer,
    subtotal: totals.subtotal,
    baseFee: totals.baseFee,
    deliveryFee: totals.deliveryFee,
    total: totals.total,
    currency,
    items: lineItems,
  };
};
