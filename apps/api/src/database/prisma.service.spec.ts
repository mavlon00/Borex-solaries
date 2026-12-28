import { afterAll, describe, expect, it } from 'vitest';

import { PrismaService } from './prisma.service';

describe('PrismaService database connection', () => {
  const databaseUrl = process.env.DATABASE_URL;

  it.skipIf(!databaseUrl)(
    'connects to PostgreSQL and executes a query',
    async () => {
      const prisma = new PrismaService();

      try {
        await prisma.onModuleInit();
        await expect(prisma.checkConnection()).resolves.toBeUndefined();
      } finally {
        await prisma.onModuleDestroy();
      }
    },
  );

  afterAll(() => {
    if (!databaseUrl) {
      console.info(
        'Database connection test skipped because DATABASE_URL is not set',
      );
    }
  });
});
