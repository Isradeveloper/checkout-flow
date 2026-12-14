import { Prisma } from '#prisma';
import { describe, expect, it, vi } from 'vitest';
import { PrismaCustomerRepository } from './prisma.customer.repository.js';

const now = new Date('2026-01-01');
const command = {
  firstName: 'Ana',
  lastName: 'Perez',
  email: 'ana@mail.com',
  phone: '+57 3001234567',
  identificationTypeCode: 'CC',
  identificationNumber: '123',
};

const makePrisma = () => ({
  identificationType: { findUnique: vi.fn().mockResolvedValue({ id: 1, code: 'CC' }) },
  customer: {
    upsert: vi.fn().mockResolvedValue({
      id: 1,
      uid: 'c1',
      firstName: 'Ana',
      lastName: 'Perez',
      email: 'ana@mail.com',
      phone: '+57 3001234567',
      identificationTypeId: 1,
      identificationNumber: '123',
      createdAt: now,
      updatedAt: now,
    }),
  },
});

describe('PrismaCustomerRepository', () => {
  it('upserts and maps to domain', async () => {
    const prisma = makePrisma();
    const repo = new PrismaCustomerRepository(prisma as never);

    const result = await repo.upsertByIdentification(command);

    expect(result.isOk()).toBe(true);
    if (result.isOk()) expect(result.value.uid).toBe('c1');
  });

  it('maps non-prisma failures to PERSISTENCE_FAILED', async () => {
    const prisma = makePrisma();
    prisma.identificationType.findUnique.mockResolvedValue(null);
    const repo = new PrismaCustomerRepository(prisma as never);

    const result = await repo.upsertByIdentification(command);

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.code).toBe('CUSTOMER_PERSISTENCE_FAILED');
    }
  });

  it('rethrows prisma exceptions', async () => {
    const prisma = makePrisma();
    const prismaError = new Prisma.PrismaClientKnownRequestError('dup', {
      code: 'P2002',
      clientVersion: '7',
    });
    prisma.customer.upsert.mockRejectedValue(prismaError);
    const repo = new PrismaCustomerRepository(prisma as never);

    await expect(repo.upsertByIdentification(command).then((r) => r._unsafeUnwrap())).rejects.toBe(prismaError);
  });
});
