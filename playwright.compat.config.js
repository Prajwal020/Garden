import { defineConfig } from '@playwright/test';
import base from './playwright.config.js';

// Pixel baselines are specific to Chrome. Run the functional and seeded
// replay checks in each other engine using its own Playwright executable.
export default defineConfig({
  ...base,
  use: { headless: true },
  grepInvert: /matches (?:phase0|v2) goldens/,
  projects: ['firefox', 'webkit'].map(browserName => ({
    name: browserName,
    use: { browserName }
  }))
});
