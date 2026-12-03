import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
  resolve: {
    alias: {
      '@traceosint/config': path.resolve(__dirname, 'packages/config/src'),
      '@traceosint/types': path.resolve(__dirname, 'packages/types/src'),
      '@traceosint/validation': path.resolve(__dirname, 'packages/validation/src'),
    },
  },
});
