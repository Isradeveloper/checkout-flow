import { createHash } from 'node:crypto';

type RequestHashCustomer = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  identificationTypeCode: string;
  identificationNumber: string;
};

type RequestHashItem = {
  productUid: string;
  quantity: number;
  unitPrice: number;
};

export const buildRequestHash = (params: {
  customer: RequestHashCustomer;
  items: RequestHashItem[];
}): string => {
  const quantityByLine = new Map<
    string,
    { productUid: string; quantity: number; unitPrice: number }
  >();

  for (const item of params.items) {
    const key = `${item.productUid}:${item.unitPrice}`;
    const current = quantityByLine.get(key);
    if (current) {
      current.quantity += item.quantity;
      continue;
    }
    quantityByLine.set(key, {
      productUid: item.productUid,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
    });
  }

  const payload = {
    customer: {
      firstName: params.customer.firstName,
      lastName: params.customer.lastName,
      email: params.customer.email.trim().toLowerCase(),
      phone: params.customer.phone,
      identificationTypeCode: params.customer.identificationTypeCode,
      identificationNumber: params.customer.identificationNumber.trim(),
    },
    items: [...quantityByLine.values()].sort((left, right) => {
      const byUid = left.productUid.localeCompare(right.productUid);
      return byUid !== 0 ? byUid : left.unitPrice - right.unitPrice;
    }),
  };

  return createHash('sha256').update(JSON.stringify(payload)).digest('hex');
};
