import { describe, expect, it, vi } from 'vitest';
import { createOrderDelivery } from './create-order-delivery.js';

describe('createOrderDelivery', () => {
  it('creates delivery with snapshot fields', async () => {
    const create = vi.fn().mockResolvedValue({ id: 1 });
    const client = { delivery: { create } };

    await createOrderDelivery(client as never, 42, {
      firstName: 'Ana',
      lastName: 'Perez',
      email: 'ana@mail.com',
      phone: '+57 3001234567',
      identificationTypeCode: 'CC',
      identificationNumber: '123',
      address: 'Calle 1',
      city: 'Bogota',
      state: 'Cundinamarca',
      zip: '110111',
      country: 'CO',
    });

    expect(create).toHaveBeenCalledWith({
      data: {
        orderId: 42,
        firstName: 'Ana',
        lastName: 'Perez',
        email: 'ana@mail.com',
        phone: '+57 3001234567',
        identificationTypeCode: 'CC',
        identificationNumber: '123',
        address: 'Calle 1',
        city: 'Bogota',
        state: 'Cundinamarca',
        zip: '110111',
        country: 'CO',
      },
    });
  });
});
