import './config/config.validation.js';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { PrismaExceptionFilter } from './modules/common/presentation/http/prisma-exception.filter.js';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { envVars } from './config/config.validation.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalFilters(new PrismaExceptionFilter());

  app.enableCors({
    origin: true,
    credentials: true,
  });

  const builder = new DocumentBuilder()
    .setTitle('Forma API')
    .setDescription('Forma catalog, checkout and payment API.')
    .setVersion('1.0')
    .addTag('Products', 'Product catalog')
    .addTag('Customers', 'Customers')
    .addTag('Orders', 'Pending order creation (checkout), order detail and delivery reads')
    .addTag('Payments', 'Transaction charging and transaction detail reads');

  if (envVars.SWAGGER_API_URL) {
    builder.addServer(envVars.SWAGGER_API_URL);
  } else {
    builder
      .addServer('http://localhost:3000', 'Direct to NestJS (local development, no proxy)');
  }

  const config = builder.build();

  const documentFactory = () => SwaggerModule.createDocument(app, config);

  SwaggerModule.setup('docs', app, documentFactory);

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
