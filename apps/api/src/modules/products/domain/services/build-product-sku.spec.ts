import { describe, expect, it } from 'vitest';
import { buildProductSku } from './build-product-sku.js';

describe('buildProductSku', () => {
  it('slugifies the name and appends a 4-char hex suffix', () => {
    expect(buildProductSku('Everyday Carry Tote')).toMatch(
      /^EVERYDAY-CARRY-TOTE-[0-9A-F]{4}$/,
    );
  });

  it('strips accents and collapses separators', () => {
    expect(buildProductSku('  Camiséta -- niño!! ')).toMatch(
      /^CAMISETA-NINO-[0-9A-F]{4}$/,
    );
  });

  it('keeps digits', () => {
    expect(buildProductSku('Bag 2000')).toMatch(/^BAG-2000-[0-9A-F]{4}$/);
  });
});
