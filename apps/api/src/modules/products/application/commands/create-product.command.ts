export type CreateProductCommand = {
  name: string;
  description: string;
  price: number;
  stock: number;
  images?: string[];
};
