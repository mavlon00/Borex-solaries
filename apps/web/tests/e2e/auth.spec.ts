import { expect, test } from '@playwright/test';
import { PrismaClient } from '@prisma/client';
import { createHash } from 'node:crypto';

process.loadEnvFile('.env');
if (!process.env.DATABASE_URL) {
  process.loadEnvFile('../../.env');
}

const prisma = new PrismaClient();

test.afterAll(async () => {
  await prisma.$disconnect();
});

test('register, logout, login, reject wrong password and reject duplicate registration', async ({
  page,
}) => {
  const email = `phase5-${Date.now()}@example.com`;
  const password = 'correct-horse-battery';

  await page.goto('/');
  await page.getByRole('button', { name: 'Register' }).click();
  await page.locator('input').nth(0).fill('Phase 5 User');
  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page.getByLabel('Settings').first()).toBeVisible();

  await page.getByLabel('Settings').first().click();
  await page.getByRole('button', { name: 'Logout' }).click();
  await expect(
    page.getByRole('button', { name: 'Continue', exact: true }),
  ).toBeVisible();

  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill(password);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByLabel('Settings').first()).toBeVisible();

  await page.getByLabel('Settings').first().click();
  await page.getByRole('button', { name: 'Logout' }).click();
  await expect(
    page.getByRole('button', { name: 'Continue', exact: true }),
  ).toBeVisible();

  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill('wrong-password-123');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByText('Invalid email or password')).toBeVisible();

  await page.getByRole('button', { name: 'Register' }).click();
  await page.locator('input').nth(0).fill('Duplicate User');
  await page.locator('input[type=email]').fill(`  ${email.toUpperCase()}  `);
  await page.locator('input[type=password]').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(
    page.getByText('An account with this email already exists'),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Continue with email' }).click();
  await page.getByRole('button', { name: 'Forgot password?' }).click();
  await page.route('**/api/v1/auth/forgot-password', async (route) => {
    await route.fulfill({
      status: 202,
      contentType: 'application/json',
      body: JSON.stringify({ status: 'ok' }),
    });
  });
  await page.locator('input[type=email]').fill(email);
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(
    page.getByText(
      'If that account exists, password reset instructions have been sent.',
    ),
  ).toBeVisible();

  const user = await prisma.user.findUniqueOrThrow({
    where: { normalizedEmail: email },
  });
  const resetToken = `phase5-reset-token-${Date.now()}-1234567890`;
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: createHash('sha256')
        .update(resetToken)
        .digest('base64url'),
      expiresAt: new Date(Date.now() + 10 * 60_000),
    },
  });

  await page.goto(`/?token=${encodeURIComponent(resetToken)}`);
  await page.locator('input[type=password]').fill('new-correct-horse-battery');
  await page.getByRole('button', { name: 'Reset password' }).click();
  await expect(
    page.getByText('Password updated. You can now continue with email.'),
  ).toBeVisible();

  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill(password);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByText('Invalid email or password')).toBeVisible();

  await page.locator('input[type=password]').fill('new-correct-horse-battery');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByLabel('Settings').first()).toBeVisible();
});
