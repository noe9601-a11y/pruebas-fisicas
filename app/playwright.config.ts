import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://localhost:4173', ...devices['Galaxy Tab S9'] ?? {}, viewport: { width: 1280, height: 800 }, hasTouch: true },
  webServer: { command: 'pnpm build && pnpm preview --port 4173', port: 4173, reuseExistingServer: true },
})
