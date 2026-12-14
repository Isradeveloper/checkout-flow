import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { CreateProductDto } from './create-product.dto.js';
import { ListProductsDto } from './list-products.dto.js';
import { UpdateProductBodyDto } from './update-product.dto.js';

const validateDto = async (cls: never, payload: unknown) =>
  validate(plainToInstance(cls, payload));

describe('CreateProductDto', () => {
  it('accepts a valid payload and trims strings', async () => {
    const instance = plainToInstance(CreateProductDto, {
      name: '  Tote  ',
      description: '  desc  ',
      price: 100,
      stock: 1,
      images: ['https://example.com/a.jpg'],
    });
    expect(await validate(instance)).toEqual([]);
    expect(instance.name).toBe('Tote');
  });

  it('rejects empty name, negative price/stock and empty images', async () => {
    const errors = await validateDto(CreateProductDto as never, {
      name: '',
      description: '',
      price: -1,
      stock: -2,
      images: [],
    });
    const props = errors.map((e) => e.property);
    expect(props).toEqual(expect.arrayContaining(['name', 'description', 'price', 'stock', 'images']));
  });

  it('rejects non-string images', async () => {
    const errors = await validateDto(CreateProductDto as never, {
      name: 'Tote',
      description: 'd',
      price: 1,
      stock: 1,
      images: [123],
    });
    expect(errors.map((e) => e.property)).toContain('images');
  });
});

describe('UpdateProductBodyDto', () => {
  it('accepts partial payloads including empty', async () => {
    expect(await validateDto(UpdateProductBodyDto as never, {})).toEqual([]);
    expect(await validateDto(UpdateProductBodyDto as never, { price: 5 })).toEqual([]);
  });

  it('rejects negative price when provided', async () => {
    const errors = await validateDto(UpdateProductBodyDto as never, { price: -1 });
    expect(errors.map((e) => e.property)).toContain('price');
  });
});

describe('ListProductsDto', () => {
  it('defaults page/pageSize and coerces strings', async () => {
    const dto = plainToInstance(ListProductsDto, { page: '2', pageSize: '5' });
    expect(dto.page).toBe(2);
    expect(dto.pageSize).toBe(5);
    expect(await validate(dto)).toEqual([]);
  });

  it('leaves missing values undefined (defaults applied downstream)', () => {
    const dto = plainToInstance(ListProductsDto, {});
    expect(dto.page).toBeUndefined();
    expect(dto.pageSize).toBeUndefined();
  });

  it('rejects non-positive page', async () => {
    const dto = plainToInstance(ListProductsDto, { page: -2 });
    expect(dto.page).toBe(-2);
    const errors = await validate(dto);
    expect(errors.map((e) => e.property)).toContain('page');
  });

  it('maps falsy page input to the default via Transform', () => {
    const dto = plainToInstance(ListProductsDto, { page: '', pageSize: '' });
    expect(dto.page).toBe(1);
    expect(dto.pageSize).toBe(10);
  });
});
