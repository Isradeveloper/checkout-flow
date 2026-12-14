import { describe, expect, it } from 'vitest';
import {
  buildPaginationMetadata,
  buildPaginatedResult,
  isValidPaginationQuery,
  normalizePaginationQuery,
} from './pagination.js';

describe('normalizePaginationQuery', () => {
  it('applies defaults page=1 pageSize=10', () => {
    expect(normalizePaginationQuery({})).toEqual({ page: 1, pageSize: 10 });
  });

  it('keeps explicit values', () => {
    expect(normalizePaginationQuery({ page: 3, pageSize: 25 })).toEqual({
      page: 3,
      pageSize: 25,
    });
  });
});

describe('isValidPaginationQuery', () => {
  it('accepts empty query and valid bounds', () => {
    expect(isValidPaginationQuery({})).toBe(true);
    expect(isValidPaginationQuery({ page: 1, pageSize: 50 })).toBe(true);
  });

  it.each([
    { page: 0 },
    { page: -1 },
    { page: 1.5 },
    { pageSize: 0 },
    { pageSize: 51 },
    { pageSize: 2.5 },
  ])('rejects %o', (params) => {
    expect(isValidPaginationQuery(params)).toBe(false);
  });
});

describe('buildPaginationMetadata', () => {
  it('computes totalPages with ceiling', () => {
    expect(
      buildPaginationMetadata({ page: 2, pageSize: 5, totalItems: 12 }),
    ).toEqual({ page: 2, pageSize: 5, totalItems: 12, totalPages: 3 });
  });

  it('returns totalPages 0 when there are no items', () => {
    expect(
      buildPaginationMetadata({ page: 1, pageSize: 10, totalItems: 0 }),
    ).toEqual({ page: 1, pageSize: 10, totalItems: 0, totalPages: 0 });
  });
});

describe('buildPaginatedResult', () => {
  it('returns items plus pagination metadata in one payload', () => {
    expect(
      buildPaginatedResult({
        items: ['a', 'b'],
        page: 1,
        pageSize: 2,
        totalItems: 5,
      }),
    ).toEqual({
      items: ['a', 'b'],
      pagination: { page: 1, pageSize: 2, totalItems: 5, totalPages: 3 },
    });
  });
});
