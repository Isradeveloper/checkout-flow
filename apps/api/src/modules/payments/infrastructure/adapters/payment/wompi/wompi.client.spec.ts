import { describe, expect, it } from 'vitest';
import { formatWompiErrorDetail, WompiRequestError } from './wompi.client.js';

describe('WompiRequestError', () => {
  it('formats validation errors for server logs', () => {
    const error = new WompiRequestError(422, {
      body: {
        type: 'INPUT_VALIDATION_ERROR',
        messages: {
          reference: ['La referencia ya ha sido usada'],
        },
      },
    });

    expect(error.message).toBe(
      'HTTP 422 | type=INPUT_VALIDATION_ERROR | reference: La referencia ya ha sido usada',
    );
  });

  it('falls back to JSON body when structure is unknown', () => {
    const detail = formatWompiErrorDetail(422, undefined, {
      error: { type: 'UNKNOWN' },
    });

    expect(detail).toContain('HTTP 422');
    expect(detail).toContain('UNKNOWN');
  });
});