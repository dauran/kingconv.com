import { defineConfig, devices } from '@playwright/test';

const base = `${(process.env.BASE_PATH ?? '/').replace(/\/*$/, '')}/`;

/** Runs against the real build, in dist/, served from the same folder as on GitHub Pages. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: 'list',
  use: { baseURL: `http://localhost:4400${base}`, trace: 'off' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'bun scripts/serve.ts',
    url: `http://localhost:4400${base}`,
    reuseExistingServer: !process.env.CI,
  },
});
