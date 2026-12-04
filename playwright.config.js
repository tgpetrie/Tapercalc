import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    channel: process.env.COMPASS_BROWSER_CHANNEL || undefined,
    launchOptions: process.env.COMPASS_BROWSER_EXECUTABLE
      ? { executablePath: process.env.COMPASS_BROWSER_EXECUTABLE }
      : undefined,
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
  },
});
