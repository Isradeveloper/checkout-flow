export type UpdateProductCommand = {
  uid: string;
  name?: string;
  description?: string;
  price?: number;
  stock?: number;
  images?: string[];
};
