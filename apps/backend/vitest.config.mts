import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    globalSetup: ['tests/setup/globalSetup.ts'],
    setupFiles: ['tests/setup/setupFile.ts'],
    testTimeout: 20_000,
    hookTimeout: 60_000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: ['src/**/*.ts'],
      // The entry point and the real DB connection take no part in integration
      // tests: the app is built via createApp() and the database is in-memory.
      exclude: ['src/index.ts', 'src/config/database.ts'],
      // Slightly below the actual numbers: what stays uncovered are defensive
      // branches that cannot be reached over HTTP.
      thresholds: {
        statements: 95,
        branches: 88,
        functions: 100,
        lines: 95,
      },
    },
  },
});
