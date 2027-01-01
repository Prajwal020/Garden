import fs from 'node:fs';
import { defineConfig } from '@playwright/test';

const chromeCandidates = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium'
].filter(Boolean);

const executablePath = process.env.PW_BUNDLED === '1' ? undefined : chromeCandidates.find(p => fs.existsSync(p));

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 45_000,
  retries: 0,
  workers: 1,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  globalSetup: './tests/global-setup.mjs',
  use: {
    headless: true,
    launchOptions: executablePath ? { executablePath } : {}
  }
});
