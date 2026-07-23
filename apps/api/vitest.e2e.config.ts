import { defineConfig } from 'vitest/config';
import swc from 'unplugin-swc';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['test/e2e/**/*.e2e-spec.ts'],
    testTimeout: 30000,
    env: {
      BAOS_NODE_ENV: 'test',
      BAOS_PORT: '3000',
      BAOS_DATABASE_URL: 'postgresql://baos:baos@localhost:5433/baos?schema=public',
      BAOS_REDIS_URL: 'redis://localhost:6379',
      BAOS_LOG_LEVEL: 'silent',
      BAOS_LOG_PRETTY: 'false',
    },
  },
  plugins: [swc.vite()],
});
