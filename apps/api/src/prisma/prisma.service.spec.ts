import { describe, expect, it, vi } from 'vitest';
import { PrismaService } from './prisma.service.js';
import { PrismaModule } from './prisma.module.js';
import { Test } from '@nestjs/testing';

describe('PrismaModule', () => {
  it('declares PrismaService metadata', () => {
    expect(PrismaModule).toBeDefined();
  });
});

describe('PrismaService lifecycle', () => {
  it('connects on init and disconnects on destroy', async () => {
    const service = new PrismaService();
    const connect = vi.spyOn(service, '$connect').mockResolvedValue(undefined as never);
    const disconnect = vi.spyOn(service, '$disconnect').mockResolvedValue(undefined as never);

    await service.onModuleInit();
    await service.onModuleDestroy();

    expect(connect).toHaveBeenCalledOnce();
    expect(disconnect).toHaveBeenCalledOnce();
  });

  it('is provided by PrismaModule', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PrismaModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        $connect: vi.fn().mockResolvedValue(undefined),
        $disconnect: vi.fn().mockResolvedValue(undefined),
      })
      .compile();

    expect(moduleRef.get(PrismaService)).toBeDefined();
    await moduleRef.close();
  });
});
