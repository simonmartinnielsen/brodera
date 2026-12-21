import { defineConfig, devices } from '@playwright/test';

const PORT = 3200;

// Desktop Chromium always runs. ALL_BROWSERS=1 (set in CI) adds Firefox, desktop Safari (WebKit),
// and phone-sized Android Chrome and iPhone Safari.
const all = Boolean(process.env.ALL_BROWSERS);

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Any Chromium-based browser works locally: set E2E_BROWSER_PATH to its executable.
        launchOptions: process.env.E2E_BROWSER_PATH ? { executablePath: process.env.E2E_BROWSER_PATH } : {},
      },
    },
    ...(all
      ? [
          { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
          { name: 'webkit', use: { ...devices['Desktop Safari'] } },
          { name: 'android', use: { ...devices['Pixel 7'] } },
          { name: 'iphone', use: { ...devices['iPhone 15'] } },
        ]
      : []),
  ],
  webServer: {
    // The real production build, served the way the static host serves it.
    command: `bun run build && PORT=${PORT} bun scripts/serve.ts --dist`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
