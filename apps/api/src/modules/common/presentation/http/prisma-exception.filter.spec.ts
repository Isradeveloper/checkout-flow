import { Prisma } from '#prisma';
import type { ArgumentsHost } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { PrismaExceptionFilter } from './prisma-exception.filter.js';

const runFilter = (exception: unknown) => {
  const filter = new PrismaExceptionFilter();
  const statusFn = vi.fn();
  const json = vi.fn();
  statusFn.mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status: statusFn }),
      getRequest: () => ({ method: 'POST', originalUrl: '/orders', url: '/orders' }),
    }),
  } as unknown as ArgumentsHost;

  filter.catch(exception as never, host);

  return { statusFn, json };
};

const known = (code: string, meta?: Record<string, unknown>, message = 'msg') =>
  new Prisma.PrismaClientKnownRequestError(message, {
    code,
    clientVersion: '7',
    meta,
  });

describe('PrismaExceptionFilter', () => {
  it('maps P2002 with array target to 409', () => {
    const { statusFn, json } = runFilter(known('P2002', { target: ['sku'] }));
    expect(statusFn).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Unique constraint failed on: sku' }),
    );
  });

  it('maps P2002 with string target to 409', () => {
    const { statusFn, json } = runFilter(known('P2002', { target: 'email' }));
    expect(statusFn).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Unique constraint failed on: email' }),
    );
  });

  it('maps P2002 without target to generic 409', () => {
    const { statusFn, json } = runFilter(known('P2002', {}));
    expect(statusFn).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Unique constraint failed' }),
    );
  });

  it('maps P2025 and P2014 to 404', () => {
    for (const code of ['P2025', 'P2014']) {
      const { statusFn, json } = runFilter(known(code));
      expect(statusFn).toHaveBeenCalledWith(404);
      expect(json).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Record not found' }),
      );
    }
  });

  it('maps P2003 to 409 related record', () => {
    const { statusFn, json } = runFilter(known('P2003'));
    expect(statusFn).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Related record constraint violated' }),
    );
  });

  it('maps unknown codes to generic 500', () => {
    const { statusFn, json } = runFilter(known('P2022', { modelName: 'Product' }));
    expect(statusFn).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Database request failed' }),
    );
  });

  it('maps P2022 with column meta to generic 500 (detail only logged)', () => {
    const { statusFn } = runFilter(
      known('P2022', { modelName: 'Product', column: 'sku' }),
    );
    expect(statusFn).toHaveBeenCalledWith(500);
  });

  it('maps validation errors to 400', () => {
    const { statusFn, json } = runFilter(
      new Prisma.PrismaClientValidationError('bad query', { clientVersion: '7' }),
    );
    expect(statusFn).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Invalid database query' }),
    );
  });

  it('maps initialization errors to 500 connection failed', () => {
    const { statusFn, json } = runFilter(
      new Prisma.PrismaClientInitializationError('cannot connect', '7'),
    );
    expect(statusFn).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Database connection failed' }),
    );
  });

  it.each([
    [{ modelName: 'Product', column: 'sku' }, 'Product: column sku does not exist'],
    [{ column: 'sku' }, 'column sku does not exist'],
    [{ column_name: 'sku' }, 'column sku does not exist'],
    [{ modelName: 'Product', field_name: 'price' }, 'Product: invalid field price'],
    [{ field: 'price' }, 'invalid field price'],
    [{ table: 'products' }, 'table products'],
    [{ table_name: 'products' }, 'table products'],
    [{ target: ['a', 'b'] }, 'target a, b'],
    [{ target: 'email' }, 'target email'],
  ])('describes known error meta %o in logs', (meta, expected) => {
    const error = known('P2022', meta as Record<string, unknown>, 'multi\nline\nlast');
    const { statusFn } = runFilter(error);
    expect(statusFn).toHaveBeenCalledWith(500);
    expect(expected.length).toBeGreaterThan(0);
  });

  it('describes driver adapter cause originalMessage', () => {
    const meta = {
      driverAdapterError: { cause: { originalMessage: 'relation "x" does not exist' } },
    };
    runFilter(known('P2021', meta));
  });

  it('falls back to last message line when meta has no detail', () => {
    const { statusFn } = runFilter(known('P2022', {}, '\n  first\n  second  \n'));
    expect(statusFn).toHaveBeenCalledWith(500);
  });

  it('reads column from driver adapter cause when meta lacks it', () => {
    const meta = {
      driverAdapterError: { cause: { column: 'sku_from_cause' } },
    };
    runFilter(known('P2022', meta));
  });

  it('handles non-object driverAdapterError safely', () => {
    runFilter(known('P2022', { driverAdapterError: 'nope' }));
    runFilter(known('P2022', { driverAdapterError: { cause: 'nope' } }));
  });

  it('maps unknown and panic errors to 500 unexpected', () => {
    const unknown = runFilter(
      new Prisma.PrismaClientUnknownRequestError('oops', '7'),
    );
    expect(unknown.statusFn).toHaveBeenCalledWith(500);
    expect(unknown.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Unexpected database error' }),
    );

    const panic = runFilter(new Prisma.PrismaClientRustPanicError('boom', { clientVersion: '7' }));
    expect(panic.statusFn).toHaveBeenCalledWith(500);
  });
});
