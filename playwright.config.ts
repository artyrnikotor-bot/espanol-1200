import { defineConfig } from '@playwright/test'
const sizes = [
  [375, 667],
  [390, 844],
  [414, 896],
  [393, 852],
]
export default defineConfig({
  testDir: 'tests/mobile',
  timeout: 60000,
  workers: 2,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173/espanol-1200/',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: (['chromium', 'webkit'] as const).flatMap((browserName) =>
    sizes.map(([width, height]) => ({
      name: browserName + '-' + width,
      use: {
        browserName,
        viewport: { width, height },
        isMobile: true,
        hasTouch: true,
        locale: 'uk-UA',
      },
    })),
  ),
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173/espanol-1200/',
    reuseExistingServer: false,
  },
})
