import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:3100',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
      },
    },
  ],
  webServer: {
    command: 'node tests/e2e/start-server.mjs',
    url: 'http://127.0.0.1:3100',
    reuseExistingServer: false,
    timeout: 90_000,
    env: {
      DATABASE_URL: 'file:../data/e2e-test.db',
      STORAGE_DRIVER: 'local',
      LOCAL_UPLOADS_DIR: './data/e2e-uploads',
      ADMIN_EMAIL: 'e2e-admin@example.test',
      // Base64 bcrypt hash of isolated E2E-only test fixture password
      ADMIN_PASSWORD_HASH_B64:
        'JDJiJDA2JHJ2TElUOFkxb2RqQTBaR1djSzZtR3VrQWROcVRmbFNHcC82a29UYkJJVmttMTlNdkNoaDEu',
      ADMIN_PASSWORD_HASH: '',
      ADMIN_PASSWORD: '',
      ADMIN_SESSION_SECRET:
        'isolated-playwright-e2e-test-session-secret-key-000001',
      TRUST_PROXY_HOPS: '0',
    },
  },
});
