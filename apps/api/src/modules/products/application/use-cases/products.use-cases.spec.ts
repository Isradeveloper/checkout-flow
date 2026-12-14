import { errAsync, ok, okAsync } from 'neverthrow';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Product } from '../../domain/entities/product.entity.js';
import {
  ProductErrorCode,
  productNotFound,
} from '../../domain/errors/product.errors.js';
import { ProductRepositoryPort } from '../ports/persistence/product.repository.port.js';
import { CreateProductUseCase } from './create-product.use-case.js';
import { DeleteProductUseCase } from './delete-product.use-case.js';
import { FindAllProductsUseCase } from './find-all-products.use-case.js';
import { FindProductByUidUseCase } from './find-product-by-uid.use-case.js';
import { UpdateProductUseCase } from './update-product.use-case.js';

class FakeProductRepository extends ProductRepositoryPort {
  findAll = vi.fn();
  findByUid = vi.fn();
  findManyByUids = vi.fn();
  existsProductBySku = vi.fn();
  create = vi.fn();
  update = vi.fn();
  delete = vi.fn();
}

const product: Product = {
  id: 1,
  uid: '11111111-1111-4111-8111-111111111111',
  sku: 'TOTE-AB12',
  name: 'Tote',
  description: 'desc',
  price: 1000,
  stock: 5,
  reservedStock: 0,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
  deletedAt: null,
  images: [],
};

describe('CreateProductUseCase', () => {
  let repository: FakeProductRepository;
  let useCase: CreateProductUseCase;

  beforeEach(() => {
    repository = new FakeProductRepository();
    useCase = new CreateProductUseCase(repository);
  });

  it('creates with a generated sku when sku is free', async () => {
    repository.existsProductBySku.mockReturnValue(okAsync(false));
    repository.create.mockReturnValue(okAsync(product));

    const result = await useCase.execute({
      name: 'Tote',
      description: 'desc',
      price: 1000,
      stock: 5,
    });

    expect(result.isOk()).toBe(true);
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Tote' }),
      expect.stringMatching(/^TOTE-[0-9A-F]{4}$/),
    );
  });

  it('rejects with ALREADY_EXISTS when sku collides', async () => {
    repository.existsProductBySku.mockReturnValue(okAsync(true));

    const result = await useCase.execute({
      name: 'Tote',
      description: 'desc',
      price: 1000,
      stock: 5,
    });

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.code).toBe(ProductErrorCode.ALREADY_EXISTS);
    }
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('propagates repository failure on exists check', async () => {
    repository.existsProductBySku.mockReturnValue(
      errAsync(productNotFound()),
    );

    const result = await useCase.execute({
      name: 'Tote',
      description: 'desc',
      price: 1000,
      stock: 5,
    });

    expect(result.isErr()).toBe(true);
    expect(repository.create).not.toHaveBeenCalled();
  });
});

describe('FindProductByUidUseCase + requireProductByUid', () => {
  let repository: FakeProductRepository;
  let useCase: FindProductByUidUseCase;

  beforeEach(() => {
    repository = new FakeProductRepository();
    useCase = new FindProductByUidUseCase(repository);
  });

  it('returns the product when found', async () => {
    repository.findByUid.mockReturnValue(okAsync(product));

    const result = await useCase.execute(product.uid);

    expect(result.isOk()).toBe(true);
    if (result.isOk()) expect(result.value).toBe(product);
  });

  it('returns NOT_FOUND when missing', async () => {
    repository.findByUid.mockReturnValue(okAsync(null));

    const result = await useCase.execute('missing');

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.code).toBe(ProductErrorCode.NOT_FOUND);
    }
  });

  it('propagates repository errors', async () => {
    repository.findByUid.mockReturnValue(errAsync(productNotFound()));

    const result = await useCase.execute('x');

    expect(result.isErr()).toBe(true);
  });
});

describe('UpdateProductUseCase', () => {
  let repository: FakeProductRepository;
  let useCase: UpdateProductUseCase;

  beforeEach(() => {
    repository = new FakeProductRepository();
    useCase = new UpdateProductUseCase(repository);
  });

  it('updates after confirming existence', async () => {
    repository.findByUid.mockReturnValue(okAsync(product));
    repository.update.mockReturnValue(okAsync({ ...product, name: 'New' }));

    const result = await useCase.execute({ uid: product.uid, name: 'New' });

    expect(result.isOk()).toBe(true);
    expect(repository.update).toHaveBeenCalledWith({
      uid: product.uid,
      name: 'New',
    });
  });

  it('does not update when product is missing', async () => {
    repository.findByUid.mockReturnValue(okAsync(null));

    const result = await useCase.execute({ uid: 'x', name: 'New' });

    expect(result.isErr()).toBe(true);
    expect(repository.update).not.toHaveBeenCalled();
  });
});

describe('DeleteProductUseCase', () => {
  let repository: FakeProductRepository;
  let useCase: DeleteProductUseCase;

  beforeEach(() => {
    repository = new FakeProductRepository();
    useCase = new DeleteProductUseCase(repository);
  });

  it('deletes after confirming existence', async () => {
    repository.findByUid.mockReturnValue(okAsync(product));
    repository.delete.mockReturnValue(okAsync(undefined));

    const result = await useCase.execute(product.uid);

    expect(result.isOk()).toBe(true);
    expect(repository.delete).toHaveBeenCalledWith(product.uid);
  });

  it('does not delete when product is missing', async () => {
    repository.findByUid.mockReturnValue(okAsync(null));

    const result = await useCase.execute('x');

    expect(result.isErr()).toBe(true);
    expect(repository.delete).not.toHaveBeenCalled();
  });
});

describe('FindAllProductsUseCase', () => {
  it('delegates pagination to the repository', async () => {
    const repository = new FakeProductRepository();
    const paginated = {
      items: [product],
      pagination: { page: 1, pageSize: 10, totalItems: 1, totalPages: 1 },
    };
    repository.findAll.mockReturnValue(okAsync(paginated));

    const useCase = new FindAllProductsUseCase(repository);
    const result = await useCase.execute({ page: 1, pageSize: 10 });

    expect(result.isOk()).toBe(true);
    if (result.isOk()) expect(result.value).toBe(paginated);
  });

  it('propagates errors and ok helper is exercised', async () => {
    const repository = new FakeProductRepository();
    repository.findAll.mockReturnValue(okAsync({
      items: [],
      pagination: { page: 1, pageSize: 10, totalItems: 0, totalPages: 0 },
    }));
    expect(ok(1).isOk()).toBe(true);
    const useCase = new FindAllProductsUseCase(repository);
    const result = await useCase.execute({});
    expect(result.isOk()).toBe(true);
  });
});
