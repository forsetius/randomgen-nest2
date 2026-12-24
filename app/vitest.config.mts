import { defineConfig } from 'vitest/config';

process.env['NODE_ENV'] = 'test';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    projects: [
      {
        test: {
          name: 'unit',
          include: ['test/unit/**/*.test.ts'],
        },
      },
      {
        test: {
          name: 'e2e-parallel',
          include: ['test/e2e/**/*.parallel.e2e-test.ts'],
          globalSetup: './test/e2e/globalAppSetup.ts',
        },
      },
      {
        test: {
          name: 'e2e-serial',
          include: ['test/e2e/**/*.serial.e2e-test.ts'],
          fileParallelism: false,
        },
      },
    ],
  },
});
