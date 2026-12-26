import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from '@playwright/test';

const PORT = 4173;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  use: {
    baseURL: `http://localhost:${PORT}`,
    // PW_CHANNEL=chrome uses the installed Chrome instead of Playwright's own browser
    channel: process.env.PW_CHANNEL,
    actionTimeout: 5_000,
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1920, height: 1080 } } },
    { name: 'mobile', use: { viewport: { width: 375, height: 812 } } },
  ],
  // Same setup as production: one Node process serves the build and the room server
  webServer: {
    command: 'npm run build && npm start',
    url: `http://localhost:${PORT}/health`,
    env: {
      PORT: String(PORT),
      DATA_DIR: join(tmpdir(), 'cybercrime-detective-e2e'),
      VITE_SERVER_URL: '',
    },
  },
});
