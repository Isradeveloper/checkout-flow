import { Image } from './image.entity.js';

export class Product {
  id: number;
  uid: string;
  sku: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  reservedStock: number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  images: Image[];
}
