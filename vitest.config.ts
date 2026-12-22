import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/features/earth/**/*.test.ts'],
    exclude: ['**/node_modules/**', 'dist/**', '.claude/**', '.wrangler/**'],
  },
});
