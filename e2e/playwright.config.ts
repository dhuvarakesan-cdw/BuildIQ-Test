import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  fullyParallel: false,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    headless: true,
    trace: 'on',
    screenshot: 'on',
    video: 'on',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: '(test -x node_modules/.bin/vite || npm install) && npm run dev -- --port 4173 --strictPort',
      cwd: '../frontend',
      url: 'http://127.0.0.1:4173/',
      reuseExistingServer: false,
      timeout: 180000,
    },
  ],
});
