import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.spec.ts'],
    env: {
      BAOS_NODE_ENV: 'test',
      BAOS_PORT: '3000',
      BAOS_DATABASE_URL: 'postgresql://baos:baos@localhost:5433/baos?schema=public',
      BAOS_REDIS_URL: 'redis://localhost:6379',
      BAOS_LOG_LEVEL: 'silent',
      BAOS_LOG_PRETTY: 'false',
    },
  },
});
