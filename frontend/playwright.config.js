import { defineConfig } from '@playwright/test';

/**
 * Playwright Real-Browser 3D & WebGL QA Configuration
 * Launches local Vite server and exercises desktop + mobile/tablet viewports
 * against real Chromium (Chrome/Edge channel fallback) with WebGL enabled.
 */
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 120000,
  expect: {
    timeout: 25000
  },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'off',
    headless: true,
    launchOptions: {
      channel: 'chrome',
      args: [
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--no-sandbox'
      ]
    }
  },
  projects: [
    {
      name: 'desktop-chrome',
      use: {
        viewport: { width: 1280, height: 720 },
        hasTouch: false
      }
    },
    {
      name: 'mobile-portrait',
      use: {
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true
      }
    },
    {
      name: 'mobile-landscape',
      use: {
        viewport: { width: 844, height: 390 },
        hasTouch: true,
        isMobile: true
      }
    },
    {
      name: 'tablet',
      use: {
        viewport: { width: 768, height: 1024 },
        hasTouch: true,
        isMobile: false
      }
    }
  ],
  webServer: process.env.PW_SKIP_WEBSERVER
    ? undefined
    : {
        command: 'node ./node_modules/vite/bin/vite.js --host 127.0.0.1 --port 4173 --strictPort',
        url: 'http://127.0.0.1:4173',
        reuseExistingServer: !process.env.CI,
        timeout: 30000
      }
});
