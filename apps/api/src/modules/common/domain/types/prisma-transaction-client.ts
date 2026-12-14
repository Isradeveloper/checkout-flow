import type { Prisma, PrismaClient } from '#prisma';

export type TransactionClient = Prisma.TransactionClient;

/** Prisma client usable inside or outside `$transaction`. */
export type DbClient = TransactionClient | PrismaClient;
