import type { Product } from '../../../products/domain/entities/product.entity.js';
import type { CreatePendingOrderItem } from '../commands/index.js';
import {
  insufficientStockIssue,
  priceMismatchIssue,
  productNotFoundIssue,
  type OrderItemIssue,
} from '../../domain/errors/index.js';
import { pricesEqual } from '../../domain/utils/prices-equal.js';

export const collectOrderItemIssues = (
  items: CreatePendingOrderItem[],
  productsByUid: Map<string, Product>,
): OrderItemIssue[] => {
  const issues: OrderItemIssue[] = [];
  const quantityByUid = new Map<string, number>();

  for (const item of items) {
    const product = productsByUid.get(item.productUid);

    if (!product) {
      issues.push(
        productNotFoundIssue({
          productUid: item.productUid,
          productName: item.productName,
        }),
      );
      continue;
    }

    if (!pricesEqual(item.expectedUnitPrice, product.price)) {
      issues.push(
        priceMismatchIssue({
          productUid: product.uid,
          productName: product.name,
          expectedUnitPrice: item.expectedUnitPrice,
          currentUnitPrice: product.price,
        }),
      );
    }

    quantityByUid.set(
      item.productUid,
      (quantityByUid.get(item.productUid) ?? 0) + item.quantity,
    );
  }

  for (const [productUid, requestedQuantity] of quantityByUid) {
    const product = productsByUid.get(productUid);
    if (!product) {
      continue;
    }

    const availableStock = product.stock - product.reservedStock;
    if (requestedQuantity > availableStock) {
      issues.push(
        insufficientStockIssue({
          productUid: product.uid,
          productName: product.name,
          requestedQuantity,
          availableStock,
        }),
      );
    }
  }

  return issues;
};
