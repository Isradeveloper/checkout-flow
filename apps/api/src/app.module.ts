import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PaymentConfigModule } from './config/payment-config.module.js';
import { CustomerModule } from './modules/customers/customer.module.js';
import { OrderModule } from './modules/orders/order.module.js';
import { PaymentModule } from './modules/payments/payment.module.js';
import { ProductModule } from './modules/products/product.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [
    PaymentConfigModule,
    PrismaModule,
    ProductModule,
    CustomerModule,
    OrderModule,
    PaymentModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
