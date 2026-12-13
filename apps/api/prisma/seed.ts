import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Prisma, PrismaClient } from '#prisma';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

type SeedClient = Prisma.TransactionClient;

const products = [
  {
    sku: 'BAG-TOTE-001',
    name: 'Everyday Carry Tote',
    description: 'A considered carryall in heavyweight organic cotton.',
    price: 189000,
    stock: 12,
    images: [
      'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=85',
    ],
  },
  {
    sku: 'HOME-CER-002',
    name: 'Studio Ceramic Set',
    description:
      'Hand-finished stoneware for the daily ritual — a thoughtfully weighted bowl and plate pair shaped for breakfast, late dinners, and the quiet moments in between. Each piece is glazed by hand so no two sets feel exactly the same, made to stay on the table for years rather than seasons.',
    price: 248000,
    stock: 8,
    images: [
      'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1578500494198-334b9226d572?auto=format&fit=crop&w=900&q=85',
    ],
  },
  {
    sku: 'PAPER-JRN-003',
    name: 'Field Notes Journal',
    description: 'A quiet place for the ideas worth keeping.',
    price: 79000,
    stock: 0,
    images: [
      'https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=900&q=85',
    ],
  },
  {
    sku: 'DAILY-BTL-004',
    name: 'Weekend Bottle',
    description: 'Double-wall steel, made to go wherever you do.',
    price: 129000,
    stock: 21,
    images: [
      'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1523362628745-0c100150b504?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1605716311530-b0d4c2a6c5c4?auto=format&fit=crop&w=900&q=85',
    ],
  },
  {
    sku: 'HOME-LMP-005',
    name: 'Arc Table Lamp',
    description: 'Warm light for late evenings and quiet desks.',
    price: 215000,
    stock: 6,
    images: [
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1543198126-a8ad8e47fb22?auto=format&fit=crop&w=900&q=85',
    ],
  },
  {
    sku: 'BAG-SLING-006',
    name: 'Crossbody Sling',
    description: 'Compact carry with enough room for the essentials.',
    price: 156000,
    stock: 14,
    images: [
      'https://images.unsplash.com/photo-1548036328-c165bcf0c6b2?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=85',
    ],
  },
  {
    sku: 'HOME-CND-007',
    name: 'Cedar Room Candle',
    description: 'A slow-burning scent for softer mornings at home.',
    price: 65000,
    stock: 30,
    images: [
      'https://images.unsplash.com/photo-1602602670526-6a5a8c1c3f9b?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1602602670403-3b0a9c8c8b8e?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=900&q=85',
    ],
  },
  {
    sku: 'DAILY-MUG-008',
    name: 'Morning Stone Mug',
    description: 'Thick-walled ceramic that keeps heat where it belongs.',
    price: 48000,
    stock: 18,
    images: [
      'https://images.unsplash.com/photo-1514228742587-6b1558fcc036?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1577937922572-104b600bc7bf?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=85',
    ],
  },
  {
    sku: 'PAPER-CRD-009',
    name: 'Letterpress Card Set',
    description: 'Eight cards for notes that deserve better paper.',
    price: 52000,
    stock: 9,
    images: [
      'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1516414447565-b14be0adf13e?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=900&q=85',
    ],
  },
  {
    sku: 'HOME-VSE-010',
    name: 'Bud Vase Pair',
    description: 'Two small vessels for a single stem or dried stem.',
    price: 98000,
    stock: 11,
    images: [
      'https://images.unsplash.com/photo-1581783898377-1c85bf937427?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1487530811176-3780de880c2d?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=900&q=85',
    ],
  },
  {
    sku: 'DAILY-TWL-011',
    name: 'Linen Hand Towel',
    description: 'Washed linen that softens with every use.',
    price: 72000,
    stock: 0,
    images: [
      'https://images.unsplash.com/photo-1631889993959-41b4e9c6e3c5?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1582735689369-4fe89db71177?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=900&q=85',
    ],
  },
  {
    sku: 'BAG-POUCH-012',
    name: 'Travel Tech Pouch',
    description: 'Cables, cards, and the small things that wander.',
    price: 89000,
    stock: 16,
    images: [
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1548036328-c165bcf0c6b2?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=85',
    ],
  },
];

const orderStatuses = [
  { code: 'PENDING', name: 'Pending', badgeColor: 'bg-amber-500' },
  { code: 'PAID', name: 'Paid', badgeColor: 'bg-green-500' },
  { code: 'CANCELLED', name: 'Cancelled', badgeColor: 'bg-gray-500' },
  { code: 'FAILED', name: 'Failed', badgeColor: 'bg-red-500' },
] as const;

const transactionStatuses = [
  { code: 'PENDING', name: 'Pending', badgeColor: 'bg-amber-500' },
  { code: 'APPROVED', name: 'Approved', badgeColor: 'bg-green-500' },
  { code: 'DECLINED', name: 'Declined', badgeColor: 'bg-red-500' },
  { code: 'VOIDED', name: 'Voided', badgeColor: 'bg-gray-500' },
  { code: 'ERROR', name: 'Error', badgeColor: 'bg-red-500' },
] as const;

const transactionTypes = [
  { code: 'PAYMENT', name: 'Payment' },
  { code: 'REFUND', name: 'Refund' },
] as const;

async function seedCatalogs(tx: SeedClient) {
  for (const status of orderStatuses) {
    const row = await tx.orderStatus.upsert({
      where: { code: status.code },
      update: { name: status.name, badgeColor: status.badgeColor },
      create: status,
    });
    console.log(`Seeded order status: ${row.code}`);
  }

  for (const status of transactionStatuses) {
    const row = await tx.transactionStatus.upsert({
      where: { code: status.code },
      update: { name: status.name, badgeColor: status.badgeColor },
      create: status,
    });
    console.log(`Seeded transaction status: ${row.code}`);
  }

  for (const type of transactionTypes) {
    const row = await tx.transactionType.upsert({
      where: { code: type.code },
      update: { name: type.name },
      create: type,
    });
    console.log(`Seeded transaction type: ${row.code}`);
  }
}

async function seedProducts(tx: SeedClient) {
  const keepSkus = products.map((product) => product.sku);

  await tx.image.deleteMany({
    where: {
      product: {
        sku: { notIn: keepSkus },
      },
    },
  });
  await tx.product.deleteMany({
    where: {
      sku: { notIn: keepSkus },
    },
  });

  for (const product of products) {
    const created = await tx.product.upsert({
      where: { sku: product.sku },
      update: {
        name: product.name,
        description: product.description,
        price: product.price,
        stock: product.stock,
        deletedAt: null,
        images: {
          deleteMany: {},
          create: product.images.map((url) => ({ url })),
        },
      },
      create: {
        sku: product.sku,
        name: product.name,
        description: product.description,
        price: product.price,
        stock: product.stock,
        images: {
          create: product.images.map((url) => ({ url })),
        },
      },
    });
    console.log(`Seeded product: ${created.sku} (${created.name})`);
  }
}

async function main() {
  await prisma.$transaction(
    async (tx) => {
      await seedCatalogs(tx);
      await seedProducts(tx);
    },
    { timeout: 60_000 },
  );
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
