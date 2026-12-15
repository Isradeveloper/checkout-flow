import type { PaginatedResult } from '../../../common/domain/types/index.js';
import type { ListPaidOrdersCommand } from '../../application/commands/index.js';
import type { Order } from '../../domain/entities/order.entity.js';
import { toOrderItemResponse } from './order-detail-response.mapper.js';

export const toListPaidOrdersCommand = (query: {
  page?: number;
  pageSize?: number;
}): ListPaidOrdersCommand => ({
  page: query.page,
  pageSize: query.pageSize,
});

/** Lightweight paid-order summary for the list endpoint. Full payment detail lives in GET /orders/:uid. */
export const toPaidOrderResponse = (order: Order) => ({
  orderUid: order.uid,
  orderNumber: order.number,
  status: order.status.code,
  currency: order.currency,
  customerId: order.customerId,
  subtotal: order.subtotal,
  baseFee: order.baseFee,
  deliveryFee: order.deliveryFee,
  total: order.total,
  items: order.items.map(toOrderItemResponse),
  createdAt: order.createdAt,
  updatedAt: order.updatedAt,
});

export const toListPaidOrdersResponse = (
  result: PaginatedResult<Order>,
) => ({
  items: result.items.map(toPaidOrderResponse),
  pagination: result.pagination,
});
