import { err, ok, type Result } from 'neverthrow';
import type { Product } from '../../../products/domain/entities/product.entity.js';
import type { CreatePendingOrderItem } from '../commands/index.js';
import {
  orderItemsInvalid,
  type OrderError,
} from '../../domain/errors/index.js';
import { collectOrderItemIssues } from './collect-order-item-issues.js';

export const indexProductsByUid = (
  products: Product[],
): Map<string, Product> =>
  new Map(products.map((product) => [product.uid, product]));

export const validateOrderItems = (
  items: CreatePendingOrderItem[],
  products: Product[],
): Result<Map<string, Product>, OrderError> => {
  const productsByUid = indexProductsByUid(products);
  const issues = collectOrderItemIssues(items, productsByUid);

  return issues.length > 0
    ? err(orderItemsInvalid(issues))
    : ok(productsByUid);
};
