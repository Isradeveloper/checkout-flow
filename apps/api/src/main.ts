import './config/config.validation.js';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { PrismaExceptionFilter } from './modules/common/presentation/http/prisma-exception.filter.js';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';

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

  const config = new DocumentBuilder()
    .setTitle('Forma API')
    .setDescription(
      'Forma catalog, checkout and payment API.'
    )
    .setVersion('1.0')
    .addTag('Products', 'Product catalog')
    .addTag('Customers', 'Customers')
    .addTag('Orders', 'Pending order creation (checkout)')
    .addTag('Payments', 'Transaction charging')
    .build();

  const documentFactory = () => SwaggerModule.createDocument(app, config);

  // Swagger UI only outside production. In ECS/ALB it is disabled so /docs
  // never leaks the API surface publicly; use the local dev server instead.
  if (process.env.NODE_ENV !== 'production') {
    SwaggerModule.setup('docs', app, documentFactory);
  }


  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
