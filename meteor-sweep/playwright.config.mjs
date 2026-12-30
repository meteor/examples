import { defineConfig } from '@playwright/test';

const port = 3395;
const baseURL = process.env.SWEEP_URL || `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './e2e',
  use: { baseURL },
  webServer: process.env.SWEEP_URL ? undefined : {
    command: `npm start -- --port ${port}`,
    url: baseURL,
    timeout: 240_000,
  },
});
