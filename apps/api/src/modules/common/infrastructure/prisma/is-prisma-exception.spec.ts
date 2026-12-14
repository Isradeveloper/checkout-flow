import { Prisma } from '#prisma';
import { describe, expect, it } from 'vitest';
import { isPrismaException } from './is-prisma-exception.js';

describe('isPrismaException', () => {
  it('detects known request errors', () => {
    const error = new Prisma.PrismaClientKnownRequestError('dup', {
      code: 'P2002',
      clientVersion: '7',
    });

    expect(isPrismaException(error)).toBe(true);
  });

  it('detects validation, initialization, unknown and panic errors', () => {
    expect(
      isPrismaException(
        new Prisma.PrismaClientValidationError('invalid', { clientVersion: '7' }),
      ),
    ).toBe(true);
    expect(
      isPrismaException(
        new Prisma.PrismaClientInitializationError('init', '7'),
      ),
    ).toBe(true);
    expect(
      isPrismaException(new Prisma.PrismaClientUnknownRequestError('unknown', '7')),
    ).toBe(true);
    expect(
      isPrismaException(new Prisma.PrismaClientRustPanicError('panic', { clientVersion: '7' })),
    ).toBe(true);
  });

  it('rejects plain errors, domain-shaped objects and primitives', () => {
    expect(isPrismaException(new Error('boom'))).toBe(false);
    expect(isPrismaException({ code: 'ORDER_PERSISTENCE_FAILED' })).toBe(false);
    expect(isPrismaException(null)).toBe(false);
    expect(isPrismaException('error')).toBe(false);
  });
});
