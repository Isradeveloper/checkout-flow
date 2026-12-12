import type { Result } from 'neverthrow';

export const unwrapResult = <T, E>(
  result: Result<T, E>,
  mapError: (error: E) => Error,
): T => {
  if (result.isOk()) {
    return result.value;
  }

  throw mapError(result.error);
};
