// `npm run balance`: bot simulations on every campaign with more seeds; writes docs/balance/report.md.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/sim.test.ts'],
    environment: 'node',
    testTimeout: 300_000,
    env: { BALANCE_REPORT: '1', SIM_SEEDS: '24' },
  },
});
