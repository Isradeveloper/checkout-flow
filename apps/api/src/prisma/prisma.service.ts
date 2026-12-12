import { PrismaClient } from '#prisma';
import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { envVars } from '../config/config.validation.js';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    const adapter = new PrismaPg({
      connectionString: envVars.DATABASE_URL,
    });
    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();
    Logger.log('Prisma connected', 'PrismaService');
  }

  async onModuleDestroy() {
    await this.$disconnect();
    Logger.log('Prisma disconnected', 'PrismaService');
  }
}
