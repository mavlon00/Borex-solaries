import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 180_000,
  expect: { timeout: 30_000 },
  fullyParallel: false,
  workers: 1,
  reporter: 'line',
  use: {
    baseURL: 'http://127.0.0.1:5173',
    channel: 'chrome',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop-chrome',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'android-phone',
      use: {
        ...devices['Pixel 7'],
        channel: 'chrome',
      },
    },
  ],
  webServer: [
    {
      command: 'cd ../.. && npm run backend:start',
      url: 'http://127.0.0.1:3001/api/v1/health',
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      command: 'cd ../.. && cd apps/web && npx vite --host 127.0.0.1',
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: true,
      timeout: 120_000,
      env: {
        VITE_API_BASE_URL: 'http://127.0.0.1:3001/api/v1',
      },
    },
  ],
});
