import { Injectable } from '@nestjs/common';
import { ResultAsync } from 'neverthrow';
import { releaseExpiredPendingReservations } from '../../../../orders/infrastructure/adapters/persistence/transactions/release-expired-pending-reservations.js';
import { PrismaService } from '../../../../../prisma/prisma.service.js';
import type {
  CreateProductCommand,
  UpdateProductCommand,
} from '../../../application/commands/index.js';
import { ProductRepositoryPort } from '../../../application/ports/persistence/product.repository.port.js';
import type { Product } from '../../../domain/entities/product.entity.js';
import type { ProductError } from '../../../domain/errors/product.errors.js';
import { mapPrismaProductToDomain } from './mappers/product.mapper.js';
import type { ListProductsCommand } from '../../../application/commands/list-products.command.js';
import type { PaginatedResult } from '../../../../common/domain/types/pagination.js';
import {
  buildPaginatedResult,
  normalizePaginationQuery,
} from '../../../../common/domain/types/pagination.js';
  
const productWithRelations = {
  images: true,
} as const;

@Injectable()
export class PrismaProductRepository extends ProductRepositoryPort {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  findAll(command: ListProductsCommand): ResultAsync<PaginatedResult<Product>, ProductError> {
    const { page, pageSize } = normalizePaginationQuery(command);
    
    return ResultAsync.fromSafePromise(
      this.withExpiredReservationsReleased(async () => {
        const [products, totalItems] = await this.prisma.$transaction([
          this.prisma.product.findMany({
            where: { deletedAt: null },
            include: productWithRelations,
            skip: (page - 1) * pageSize,
            take: pageSize,
          }),
          this.prisma.product.count({
            where: { deletedAt: null },
          }),
        ]);
        
        return buildPaginatedResult({
          items: products.map(mapPrismaProductToDomain),
          page,
          pageSize,
          totalItems,
        });
      }),
    );
  }

  findByUid(uid: string): ResultAsync<Product | null, ProductError> {
    return ResultAsync.fromSafePromise(
      this.withExpiredReservationsReleased(() =>
        this.prisma.product.findFirst({
          where: { uid, deletedAt: null },
          include: productWithRelations,
        }),
      ),
    ).map((product) => (product ? mapPrismaProductToDomain(product) : null));
  }

  findManyByUids(uids: string[]): ResultAsync<Product[], ProductError> {
    if (uids.length === 0) {
      return ResultAsync.fromSafePromise(Promise.resolve([]));
    }

    return ResultAsync.fromSafePromise(
      this.withExpiredReservationsReleased(() =>
        this.prisma.product.findMany({
          where: { uid: { in: uids }, deletedAt: null },
          include: productWithRelations,
        }),
      ),
    ).map((products) => products.map(mapPrismaProductToDomain));
  }

  private async withExpiredReservationsReleased<T>(
    read: () => Promise<T>,
  ): Promise<T> {
    // Bounded batch inside releaseExpiredPendingReservations keeps this
    // cleanup transaction well under the explicit timeout.
    await this.prisma.$transaction(
      async (tx) => {
        await releaseExpiredPendingReservations(tx);
      },
      { timeout: 15_000 },
    );
    return read();
  }

  existsProductBySku(sku: string): ResultAsync<boolean, ProductError> {
    return ResultAsync.fromSafePromise(
      this.prisma.product.findUnique({
        where: { sku },
        select: { id: true },
      }),
    ).map((product) => product !== null);
  }

  create(
    command: CreateProductCommand,
    sku: string,
  ): ResultAsync<Product, ProductError> {
    const { images, ...productData } = command;

    return ResultAsync.fromSafePromise(
      this.prisma.product.create({
        data: {
          ...productData,
          sku,
          images: images?.length
            ? { create: images.map((url) => ({ url })) }
            : undefined,
        },
        include: productWithRelations,
      }),
    ).map(mapPrismaProductToDomain);
  }

  update(command: UpdateProductCommand): ResultAsync<Product, ProductError> {
    const { uid, images, ...productData } = command;

    return ResultAsync.fromSafePromise(
      this.prisma.product.update({
        where: { uid },
        data: {
          ...productData,
          ...(images !== undefined && {
            images: {
              deleteMany: {},
              create: images.map((url) => ({ url })),
            },
          }),
        },
        include: productWithRelations,
      }),
    ).map(mapPrismaProductToDomain);
  }

  delete(uid: string): ResultAsync<void, ProductError> {
    return ResultAsync.fromSafePromise(
      this.prisma.product.update({
        where: { uid },
        data: { deletedAt: new Date() },
      }),
    ).map(() => undefined);
  }
}
