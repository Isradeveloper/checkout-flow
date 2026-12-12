import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '#prisma';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

const products = [
  {
    sku: 'WH-NOISE-001',
    name: 'Auriculares inalámbricos NoiseCancel Pro',
    description:
      'Auriculares over-ear con cancelación activa de ruido, 40 h de batería y carga rápida USB-C.',
    price: 249.99,
    images: [
      'https://picsum.photos/seed/WH-NOISE-001-1/800/800',
      'https://picsum.photos/seed/WH-NOISE-001-2/800/800',
      'https://picsum.photos/seed/WH-NOISE-001-3/800/800',
    ],
  },
  {
    sku: 'KB-MECH-002',
    name: 'Teclado mecánico Compact 75%',
    description:
      'Teclado mecánico compacto con switches hot-swap, RGB por tecla y carcasa de aluminio.',
    price: 129.5,
    images: [
      'https://picsum.photos/seed/KB-MECH-002-1/800/800',
      'https://picsum.photos/seed/KB-MECH-002-2/800/800',
      'https://picsum.photos/seed/KB-MECH-002-3/800/800',
    ],
  },
  {
    sku: 'MS-ERG-003',
    name: 'Mouse ergonómico Vertical Grip',
    description:
      'Mouse vertical inalámbrico con sensor óptico de 4000 DPI y diseño para reducir fatiga.',
    price: 59.99,
    images: [
      'https://picsum.photos/seed/MS-ERG-003-1/800/800',
      'https://picsum.photos/seed/MS-ERG-003-2/800/800',
      'https://picsum.photos/seed/MS-ERG-003-3/800/800',
    ],
  },
  {
    sku: 'MN-ULTRA-004',
    name: 'Monitor UltraWide 34" QHD',
    description:
      'Monitor curvo 34 pulgadas QHD 144 Hz, HDR400 y puertos USB-C con power delivery.',
    price: 499.0,
    images: [
      'https://picsum.photos/seed/MN-ULTRA-004-1/800/800',
      'https://picsum.photos/seed/MN-ULTRA-004-2/800/800',
      'https://picsum.photos/seed/MN-ULTRA-004-3/800/800',
    ],
  },
  {
    sku: 'CH-USB-005',
    name: 'Hub USB-C 7 en 1',
    description:
      'Adaptador multipuerto con HDMI 4K, lectora SD/microSD, USB 3.0 y carga PD 100 W.',
    price: 45.0,
    images: [
      'https://picsum.photos/seed/CH-USB-005-1/800/800',
      'https://picsum.photos/seed/CH-USB-005-2/800/800',
      'https://picsum.photos/seed/CH-USB-005-3/800/800',
    ],
  },
];

async function main() {
  for (const product of products) {
    const created = await prisma.product.upsert({
      where: { sku: product.sku },
      update: {},
      create: {
        sku: product.sku,
        name: product.name,
        description: product.description,
        price: product.price,
        stock: 100,
        images: {
          create: product.images.map((url) => ({ url })),
        },
      },
    });
    console.log(`Seeded product: ${created.sku} (${created.name})`);
  }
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
