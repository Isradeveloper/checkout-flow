import 'dotenv/config';
import {
  IDENTIFICATION_TYPES,
  ORDER_STATUSES,
  PAYMENT_PROVIDERS,
  TRANSACTION_STATUSES,
  TRANSACTION_TYPES,
} from '@checkout-flow/catalog';
import { PrismaPg } from '@prisma/adapter-pg';
import { Prisma, PrismaClient } from '../src/generated/prisma/client.js';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

type SeedClient = Prisma.TransactionClient;

const products = [
  {
    sku: 'TECH-PHN-001',
    name: 'Nova Pro X18 Smartphone',
    description:
      'Flagship smartphone with a high-resolution display and refined edges, made for people who live between photos, video, and apps. Its main camera captures scenes in great detail in any light, while the long-lasting battery powers full days without depending on the charger. Premium finish and smooth performance for work, entertainment, and content creation.',
    price: 4999000,
    stock: 15,
    images: [
      'https://res.cloudinary.com/isradeveloper/image/upload/v1797352932/Apple-iPhone-18-Pro-2up-Geo-260909-lp.jpg.news_app_ed_mjoltu.webp',
      'https://res.cloudinary.com/isradeveloper/image/upload/v1797352932/iphone-18-pro_mxb8w7.webp',
    ],
  },
  {
    sku: 'TECH-LPT-002',
    name: 'Lumen Air 14 Laptop',
    description:
      'Ultra-thin laptop with an efficient processor and a sharp display, ideal for working, studying, and creating from anywhere without sacrificing battery life. Its comfortable keyboard, precise trackpad, and lightweight chassis make it the perfect companion for the office, university, and travel. Includes modern connectivity and fast storage so everything opens instantly.',
    price: 3899000,
    stock: 10,
    images: [
      'https://res.cloudinary.com/isradeveloper/image/upload/v1797353312/b00-Surface-Laptop-Snapdragon-8Ed-JD-Front_clpxlo.webp',
    ],
  },
  {
    sku: 'TECH-AUD-003',
    name: 'AeroSound Over-Ear Wireless Headphones',
    description:
      'Over-ear wireless headphones with active noise cancellation and immersive sound to help you focus or unwind anywhere. Soft ear cushions, long-lasting battery, and intuitive controls designed for hours of listening without strain. Perfect for work, study, the gym, and long trips.',
    price: 649000,
    stock: 25,
    images: [
      'https://res.cloudinary.com/isradeveloper/image/upload/v1797353346/6de48f1507953676_AUD009fqBK-soundform-engage-overear-enc-headphones-web-gallery-01_dm024q.webp',
      'https://res.cloudinary.com/isradeveloper/image/upload/v1797353347/GUEST_ab5e01ad-d628-40b9-bef2-cc325776f5e4_nohpsa.webp',
    ],
  },
  {
    sku: 'TECH-WAT-004',
    name: 'Pulse Smartwatch Series 9',
    description:
      'Smartwatch with a bright display and complete health and activity tracking: steps, sleep, heart rate, and workouts in one place. Smart notifications, water resistance, and interchangeable bands to match your style every day. Your pulse, your pace, and your goals, always in sight.',
    price: 1099000,
    stock: 18,
    images: [
      'https://res.cloudinary.com/isradeveloper/image/upload/v1797353493/61hDZx1bOoL._AC_UL375_SR375_375__liawzj.webp',
      'https://res.cloudinary.com/isradeveloper/image/upload/v1797353492/71tTtd9PaZL._AC_UF894_1000_QL80__ezkm18.webp',
    ],
  },
  {
    sku: 'HOME-BTL-005',
    name: 'Terra Steel Reusable Bottle 750ml',
    description:
      'Reusable stainless steel bottle with vacuum insulation that keeps your drinks cold or hot for hours. Practical 750 ml capacity, leak-proof sealed lid, and a matte finish that does not retain odors or flavors. A durable companion for the gym, the office, and any adventure.',
    price: 89000,
    stock: 40,
    images: [
      'https://res.cloudinary.com/isradeveloper/image/upload/v1797353533/CircularCo-Website_-Stainless-Steel_Reusable-Bottle_-Seaglass-Green-_750ml_bcb0o8.webp',
      'https://res.cloudinary.com/isradeveloper/image/upload/v1797353533/mhl-flask-opener-6900-copy-669195e056bae.jpg_knwowt.webp',
    ],
  },
  {
    sku: 'BAG-PAK-006',
    name: 'Trail Pro 34L Backpack',
    description:
      '34-liter backpack with a padded laptop compartment and smart organization for cables, books, and everyday essentials. Ergonomic back panel and water-resistant materials to move comfortably in any weather. Designed for the city, university, and weekend trips.',
    price: 349000,
    stock: 14,
    images: [
      'https://res.cloudinary.com/isradeveloper/image/upload/v1797353565/Pro34L_front3_4right_gtoaoh.webp',
    ],
  },
  {
    sku: 'BEAUTY-PRF-007',
    name: 'Royale Morocco Eau de Parfum',
    description:
      'Warm and elegant eau de parfum with spicy and woody notes that linger on the skin for hours. A versatile scent for day and night, presented in a refined bottle ready for gifting. For those who prefer to leave a mark without saying a word.',
    price: 459000,
    stock: 12,
    images: [
      'https://res.cloudinary.com/isradeveloper/image/upload/v1797353597/RDP-Royale_Social1_4-5_za0xc4.webp',
      'https://res.cloudinary.com/isradeveloper/image/upload/v1797353597/Morocco_PDP_Thumbnail_dbrtae.webp',
    ],
  },
  {
    sku: 'BEAUTY-CRM-008',
    name: 'HydraGlow Moisturizing Cream',
    description:
      'Lightweight, fast-absorbing facial moisturizing cream that nourishes the skin without leaving a greasy feel. With hydrating ingredients that help maintain elasticity and the natural glow of your face throughout the day. Suitable for daily care of all skin types.',
    price: 139000,
    stock: 35,
    images: [
      'https://res.cloudinary.com/isradeveloper/image/upload/v1797353641/63f2b83a-7915-4e2c-9d44-2840e1389e91.46fb38549baa1978bf189a170752c184_bpnrzb.webp',
    ],
  },
  {
    sku: 'FASH-SGL-009',
    name: 'Solstice Polarized Sunglasses',
    description:
      'Sunglasses with UV protection and polarized lenses that reduce glare and protect your eyes in style. Lightweight, durable frame made for sunny days in the city, at the beach, or on the road. Includes a protective case to take them anywhere.',
    price: 259000,
    stock: 20,
    images: [
      'https://res.cloudinary.com/isradeveloper/image/upload/v1797353666/shadedeye-safety-glasses-85901-16-64_600_adkdna.webp',
      'https://res.cloudinary.com/isradeveloper/image/upload/v1797353666/C1-Sunglasses-solglas_C3_B6gon-PP93C1-6010-D_fgorot.webp',
    ],
  },
  {
    sku: 'TECH-SPK-010',
    name: 'GripGo Bluetooth Speaker',
    description:
      'Portable, compact Bluetooth speaker with powerful sound to fill any space, at home or outdoors. Long-lasting rechargeable battery, splash-resistant design, and simple controls to play your music wirelessly. The ideal companion for gatherings, outings, and afternoons with friends.',
    price: 549000,
    stock: 16,
    images: [
      'https://res.cloudinary.com/isradeveloper/image/upload/v1797353709/LS_JBL_GRIP_RED_HERO_0026_x3_uwsniz.webp',
    ],
  },
  {
    sku: 'TECH-TV-011',
    name: 'VisionMax 4K Smart Television',
    description:
      '4K smart TV with a large-format display, vibrant colors, and deep contrast for home cinema. Direct access to your favorite streaming platforms, wireless connectivity, and integrated sound that enhances every scene. Ideal for sports, series, and video games on the big screen.',
    price: 2699000,
    stock: 7,
    images: [
      'https://res.cloudinary.com/isradeveloper/image/upload/v1797353732/81pieXC63IL_sjxmoz.webp',
    ],
  },
  {
    sku: 'TECH-CAM-012',
    name: 'Instax Mini SE Instant Camera',
    description:
      'Compact, colorful instant camera that prints your photos on the spot, ideal for sharing memories with friends and family. Automatic exposure, built-in flash, and a lightweight design made to take to parties, trips, and outings. Point, shoot, and keep the moment on real paper.',
    price: 489000,
    stock: 22,
    images: [
      'https://res.cloudinary.com/isradeveloper/image/upload/v1797364625/Instax_MiniSE_Blue_3QRight_sRGB_V1C_axazly.webp',
      'https://res.cloudinary.com/isradeveloper/image/upload/v1797353761/61JavBEclHL_pzkkqd.webp',
    ],
  },
];

async function seedCatalogs(tx: SeedClient) {
  for (const type of IDENTIFICATION_TYPES) {
    const row = await tx.identificationType.upsert({
      where: { code: type.code },
      update: { name: type.name },
      create: { ...type },
    });
    console.log(`Seeded identification type: ${row.code}`);
  }

  for (const status of ORDER_STATUSES) {
    const row = await tx.orderStatus.upsert({
      where: { code: status.code },
      update: { name: status.name, badgeColor: status.badgeColor },
      create: { ...status },
    });
    console.log(`Seeded order status: ${row.code}`);
  }

  for (const status of TRANSACTION_STATUSES) {
    const row = await tx.transactionStatus.upsert({
      where: { code: status.code },
      update: { name: status.name, badgeColor: status.badgeColor },
      create: { ...status },
    });
    console.log(`Seeded transaction status: ${row.code}`);
  }

  for (const type of TRANSACTION_TYPES) {
    const row = await tx.transactionType.upsert({
      where: { code: type.code },
      update: { name: type.name },
      create: { ...type },
    });
    console.log(`Seeded transaction type: ${row.code}`);
  }

  for (const provider of PAYMENT_PROVIDERS) {
    const row = await tx.paymentProvider.upsert({
      where: { code: provider.code },
      update: { name: provider.name },
      create: { ...provider },
    });
    console.log(`Seeded payment provider: ${row.code}`);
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
  
    await tx.payment.deleteMany({})
    await tx.order.deleteMany({})
    await tx.orderItem.deleteMany({})
    await tx.product.deleteMany({});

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
