import 'reflect-metadata';

import { InternalAccessAuditAction, InternalAccessRole, PrismaClient, Prisma, UserRole } from '@prisma/client';
import { normalizeEmail } from '../auth/email-normalization';

function getEmailArgument(args: string[]): string | undefined {
  const index = args.indexOf('--email');
  const inline = args.find((argument) => argument.startsWith('--email='));
  return inline?.slice('--email='.length) ?? (index >= 0 ? args[index + 1] : undefined);
}

async function bootstrapSuperAdmin(): Promise<void> {
  const email = getEmailArgument(process.argv.slice(2));
  if (!email || !email.includes('@')) {
    console.error('Usage: npm run backend:admin:bootstrap -- --email <registered-account-email>');
    process.exitCode = 2;
    return;
  }

  const prisma = new PrismaClient();
  try {
    await prisma.$transaction(
      async (transaction) => {
        const existingSuperAdmin = await transaction.user.findFirst({
          where: { role: UserRole.SUPER_ADMIN },
          select: { id: true },
        });
        if (existingSuperAdmin) {
          throw new Error('A super administrator is already configured');
        }

        const target = await transaction.user.findUnique({
          where: { normalizedEmail: normalizeEmail(email) },
          select: { id: true },
        });
        if (!target) {
          throw new Error('No registered account matches the supplied email');
        }

        await transaction.user.update({
          where: { id: target.id },
          data: { role: UserRole.SUPER_ADMIN },
        });
        await transaction.internalAccessAudit.create({
          data: {
            actorId: target.id,
            targetId: target.id,
            role: InternalAccessRole.SUPER_ADMIN,
            action: InternalAccessAuditAction.SUPER_ADMIN_BOOTSTRAPPED,
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
    console.info('Super administrator bootstrap completed.');
  } catch (error) {
    console.error(
      error instanceof Error
        ? error.message
        : 'Super administrator bootstrap failed.',
    );
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

void bootstrapSuperAdmin();
