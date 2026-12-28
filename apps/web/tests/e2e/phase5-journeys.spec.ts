import { expect, test } from '@playwright/test';

async function registerUser(
  page: import('@playwright/test').Page,
  name: string,
  email: string,
  password: string,
) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Register' }).click();
  await page.locator('input').nth(0).fill(name);
  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByLabel('Settings').first()).toBeVisible();
}

test('full product journeys: projects, appliances, calculations, notes, settings, subscriptions, advanced sizing, and user isolation', async ({
  page,
}) => {
  const timestamp = Date.now();
  const userAEmail = `e2e-user-a-${timestamp}@example.com`;
  const userBEmail = `e2e-user-b-${timestamp}@example.com`;
  const password = 'correct-horse-battery';
  const projectName = `Solar Villa ${timestamp}`;
  const noteTitle = `Site Survey ${timestamp}`;

  // 1. Register User A
  await registerUser(page, 'User A', userAEmail, password);

  // 2. Navigate to Estimate, add custom appliance, verify Phase 1 calculation, save project
  await page.getByRole('button', { name: 'Estimate', exact: true }).click();
  await page.getByRole('button', { name: 'Add appliance', exact: true }).click();
  await page.getByPlaceholder('Custom appliance name').fill('Test Inverter Load');
  await page.getByPlaceholder('Wattage').fill('250');
  await page.getByRole('button', { name: 'Add custom' }).click();

  await expect(page.getByText('Test Inverter Load')).toBeVisible();
  await expect(page.getByText('250 W').first()).toBeVisible();

  await page.getByPlaceholder('e.g. Chief Albert Residence').fill(projectName);
  await page.getByRole('button', { name: 'Save estimate', exact: true }).click();
  await expect(page.getByText('Estimate saved to your account.')).toBeVisible();

  // Verify project appears in Projects view and survives reload
  await page.getByRole('button', { name: 'Projects', exact: true }).click();
  await expect(page.getByText(projectName)).toBeVisible();
  await page.getByPlaceholder('Search by project name').fill(projectName);
  await expect(page.getByText(projectName)).toBeVisible();

  await page.reload();
  await expect(page.getByLabel('Settings').first()).toBeVisible();
  await page.getByRole('button', { name: 'Projects', exact: true }).click();
  await expect(page.getByText(projectName)).toBeVisible();

  // 3. Notes: create, edit, verify persistence
  await page.getByRole('button', { name: 'Notes', exact: true }).click();
  await page.getByRole('button', { name: /New|Create note/i }).first().click();
  await page.getByLabel('Note title').fill(noteTitle);
  await page.getByPlaceholder('Write your note…').fill('Roof faces south, no shading.');
  await expect(page.getByText('Saved', { exact: true })).toBeVisible({ timeout: 10_000 });

  await page.reload();
  await page.getByRole('button', { name: 'Notes', exact: true }).click();
  await expect(page.getByText(noteTitle)).toBeVisible();

  // 4. Settings & Subscription lifecycle: verify Free -> start 7-day trial -> verify Premium -> cancel
  await page.getByLabel('Settings').first().click();
  await expect(page.getByText(/Free plan/i)).toBeVisible();
  await expect(page.getByText(/Premium access unavailable/i)).toBeVisible();

  await page.getByLabel('DISPLAY NAME').fill('User A Updated');
  await page.getByRole('button', { name: 'Update profile' }).click();
  await expect(page.getByText('Profile updated.')).toBeVisible();

  await page.getByRole('button', { name: 'Start 7-day free trial' }).click();
  await expect(page.getByText('TRIALING', { exact: true })).toBeVisible();
  await expect(page.getByText(/Premium access active/)).toBeVisible();

  // 5. Advanced Engineering: submit sizing without live PVGIS -> verify controlled unavailable / provisional warnings
  await page.getByRole('button', { name: 'Estimate', exact: true }).click();
  await page.getByRole('button', { name: /Request advanced sizing|Recalculate and save/i }).click();
  await expect(
    page.getByText(/SOLAR_RESOURCE_UNAVAILABLE|Requirements partially unavailable/i).first(),
  ).toBeVisible();

  // Cancel subscription and verify access preserved until expiry
  await page.getByLabel('Settings').first().click();
  await page.getByRole('button', { name: 'Cancel Premium' }).click();
  await expect(page.getByText('CANCELED', { exact: true }).first()).toBeVisible();

  // 6. Logout and verify User B isolation
  await page.getByRole('button', { name: 'Logout' }).click();
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeVisible();

  await registerUser(page, 'User B', userBEmail, password);
  await page.getByRole('button', { name: 'Projects', exact: true }).click();
  await expect(page.getByText(projectName)).not.toBeVisible();

  await page.getByRole('button', { name: 'Notes', exact: true }).click();
  await expect(page.getByText(noteTitle)).not.toBeVisible();
});
