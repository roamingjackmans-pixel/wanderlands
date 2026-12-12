import { defineConfig, devices } from '@playwright/test';

// Desktop only (the game is made for a mouse). WebGL runs on SwiftShader so it works headless.
const PORT = 5195;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 180_000,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}/games/wanderlands/`,
    trace: 'retain-on-failure',
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  projects: [{ name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } }],
  webServer: {
    command: `npx vite --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/games/wanderlands/`,
    reuseExistingServer: true,
    timeout: 90_000,
  },
});
