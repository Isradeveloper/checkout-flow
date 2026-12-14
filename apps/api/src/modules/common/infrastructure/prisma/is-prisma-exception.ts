import { Prisma } from '#prisma';

export type PrismaException =
  | Prisma.PrismaClientKnownRequestError
  | Prisma.PrismaClientValidationError
  | Prisma.PrismaClientInitializationError
  | Prisma.PrismaClientUnknownRequestError
  | Prisma.PrismaClientRustPanicError;

export const isPrismaException = (cause: unknown): cause is PrismaException =>
  cause instanceof Prisma.PrismaClientKnownRequestError ||
  cause instanceof Prisma.PrismaClientValidationError ||
  cause instanceof Prisma.PrismaClientInitializationError ||
  cause instanceof Prisma.PrismaClientUnknownRequestError ||
  cause instanceof Prisma.PrismaClientRustPanicError;
