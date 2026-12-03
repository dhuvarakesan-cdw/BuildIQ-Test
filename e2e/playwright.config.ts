import { defineConfig, devices } from '@playwright/test';

const frontendURL = 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  fullyParallel: false,
  retries: 0,
  use: {
    baseURL: frontendURL,
    headless: true,
    trace: 'on',
    screenshot: 'on',
    video: 'on',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    cwd: '../frontend',
    command: [
      'if [ ! -x node_modules/.bin/vite ] || [ ! -x node_modules/.bin/tsc ]; then npm ci; fi',
      'npm run build -- --outDir ../e2e/.tmp/frontend-dist --emptyOutDir',
      'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort --outDir ../e2e/.tmp/frontend-dist',
    ].join(' && '),
    url: frontendURL,
    reuseExistingServer: false,
    timeout: 180000,
  },
});
