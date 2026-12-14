import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { describe, expect, it } from 'vitest';
import { ToLowerCase } from './to-lowercase.decorator.js';
import { Trim } from './trim.decorator.js';

class SampleDto {
  @Trim()
  @ToLowerCase()
  code?: string;

  @Trim()
  count?: number;
}

describe('Trim decorator', () => {
  it('trims strings and passes through non-strings', () => {
    const instance = plainToInstance(SampleDto, {
      code: '  ABC  ',
      count: 42,
    });

    expect(instance.code).toBe('abc');
    expect(instance.count).toBe(42);
  });

  it('leaves undefined values untouched', () => {
    const instance = plainToInstance(SampleDto, {});

    expect(instance.code).toBeUndefined();
    expect(instance.count).toBeUndefined();
  });
});

describe('ToLowerCase decorator', () => {
  it('lowercases strings and passes through non-strings', () => {
    const instance = plainToInstance(SampleDto, { code: 'AbC' });

    expect(instance.code).toBe('abc');
  });
});
