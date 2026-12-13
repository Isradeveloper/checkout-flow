import type {
  Image as PrismaImage,
  Product as PrismaProduct,
} from '#prisma';
import { parseDecimalToNumber } from '../../../../../common/infrastructure/utils/parsers.util.js';
import { Image } from '../../../../domain/entities/image.entity.js';
import { Product } from '../../../../domain/entities/product.entity.js';

type PrismaProductWithRelations = PrismaProduct & {
  images: PrismaImage[];
};

export const mapPrismaImageToDomain = (image: PrismaImage): Image => ({
  id: image.id,
  uid: image.uid,
  url: image.url,
  productId: image.productId,
  createdAt: image.createdAt,
  updatedAt: image.updatedAt,
});

export const mapPrismaProductToDomain = (
  product: PrismaProductWithRelations,
): Product => ({
  id: product.id,
  uid: product.uid,
  sku: product.sku,
  name: product.name,
  description: product.description,
  price: parseDecimalToNumber(product.price) ?? 0,
  stock: product.stock,
  reservedStock: product.reservedStock,
  createdAt: product.createdAt,
  updatedAt: product.updatedAt,
  deletedAt: product.deletedAt,
  images: product.images.map(mapPrismaImageToDomain),
});
