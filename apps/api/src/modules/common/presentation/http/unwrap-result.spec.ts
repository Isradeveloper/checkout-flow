import { err, ok } from 'neverthrow';
import { describe, expect, it, vi } from 'vitest';
import { unwrapResult } from './unwrap-result.js';

describe('unwrapResult', () => {
  it('returns the value on ok without calling the mapper', () => {
    const mapError = vi.fn((error: string) => new Error(error));

    expect(unwrapResult(ok(42), mapError)).toBe(42);
    expect(mapError).not.toHaveBeenCalled();
  });

  it('throws the mapped error on err', () => {
    const mapError = (error: string) => new RangeError(error);

    expect(() => unwrapResult(err('bad'), mapError)).toThrow(RangeError);
    expect(() => unwrapResult(err('bad'), mapError)).toThrow('bad');
  });
});
