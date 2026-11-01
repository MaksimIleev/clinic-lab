import { defineConfig, devices } from '@playwright/test';
import { e2eEnv } from './tests/e2e/config/env';

// Layout: tests/e2e/pages (page objects), tests/e2e/tests (specs), tests/e2e/config (env + global setup).
// One worker and no retries: every spec shares one database, and a flaky test must fail visibly.
export default defineConfig({
  testDir: './tests/e2e/tests',
  testMatch: '**/*.spec.ts',
  globalSetup: './tests/e2e/config/global-setup.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  use: {
    baseURL: e2eEnv.baseURL,
  },
  webServer: {
    command: 'npm run dev',
    // Through the Vite proxy: only a server whose API and DB both answer is reused (a stale dev server gives 404).
    url: `${e2eEnv.baseURL}/api/health`,
    reuseExistingServer: true,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
