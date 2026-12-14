export type PaginationQuery = {
  page: number;
  pageSize: number;
};

export type PaginationMetadata = {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
};

export type PaginatedResult<T> = {
  items: T[];
  pagination: PaginationMetadata;
};

export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 50;

export const normalizePaginationQuery = (params: {
  page?: number;
  pageSize?: number;
}): PaginationQuery => ({
  page: params.page ?? DEFAULT_PAGE,
  pageSize: params.pageSize ?? DEFAULT_PAGE_SIZE,
});

export const isValidPaginationQuery = (params: {
  page?: number;
  pageSize?: number;
}): boolean => {
  const isValidValue = (value: number | undefined): boolean =>
    value === undefined || (Number.isInteger(value) && value >= 1);

  if (!isValidValue(params.page) || !isValidValue(params.pageSize)) {
    return false;
  }

  return normalizePaginationQuery(params).pageSize <= MAX_PAGE_SIZE;
};

export const buildPaginationMetadata = (params: {
  page: number;
  pageSize: number;
  totalItems: number;
}): PaginationMetadata => ({
  page: params.page,
  pageSize: params.pageSize,
  totalItems: params.totalItems,
  totalPages:
    params.totalItems === 0
      ? 0
      : Math.ceil(params.totalItems / params.pageSize),
});

export const buildPaginatedResult = <T>(params: {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
}): PaginatedResult<T> => ({
  items: params.items,
  pagination: buildPaginationMetadata({
    page: params.page,
    pageSize: params.pageSize,
    totalItems: params.totalItems,
  }),
});
