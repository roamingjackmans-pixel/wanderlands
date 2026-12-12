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
    // fake microphones (a beep) so the voice chat spec can run without hardware or a permission prompt
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] },
  },
  projects: [{ name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } }],
  webServer: {
    command: `npx vite --port ${PORT} --strictPort --bypass-lock`,
    // the voice spec runs its own Shoallhell server on this port (the dev proxy points there)
    env: { SHOALLHELL_SERVER: 'http://localhost:3098' },
    url: `http://localhost:${PORT}/games/wanderlands/`,
    reuseExistingServer: true,
    timeout: 90_000,
  },
});
