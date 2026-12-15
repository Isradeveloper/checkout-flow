import { err, ok, type ResultAsync } from 'neverthrow';
import {
  orderNotFound,
  transactionNotFound,
  type OrderError,
} from '../../domain/errors/index.js';

export const requireOrderDetail = <TDetail>(
  detail: ResultAsync<TDetail | null, OrderError>,
): ResultAsync<TDetail, OrderError> =>
  detail.andThen((value) =>
    value ? ok(value) : err(orderNotFound()),
  );

export const requireTransactionDetail = <TDetail>(
  detail: ResultAsync<TDetail | null, OrderError>,
): ResultAsync<TDetail, OrderError> =>
  detail.andThen((value) =>
    value ? ok(value) : err(transactionNotFound()),
  );
