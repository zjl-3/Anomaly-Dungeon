import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4173/Anomaly-Dungeon/';
const browserChannel = process.env.CI ? undefined : 'msedge';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  // 每个页面都会加载真实的 Phaser 场景；串行运行，避免无 GPU 的浏览器互相抢占导致超时。
  workers: 1,
  timeout: 60_000,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        channel: browserChannel,
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'mobile',
      use: {
        ...devices['Pixel 7'],
        channel: browserChannel,
      },
    },
  ],
});
