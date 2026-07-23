import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module';

describe('Health (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.BAOS_NODE_ENV = 'test';
    process.env.BAOS_PORT = '3000';
    process.env.BAOS_DATABASE_URL =
      process.env.BAOS_DATABASE_URL ?? 'postgresql://baos:baos@localhost:5433/baos?schema=public';
    process.env.BAOS_REDIS_URL = process.env.BAOS_REDIS_URL ?? 'redis://localhost:6379';
    process.env.BAOS_LOG_LEVEL = 'silent';
    process.env.BAOS_LOG_PRETTY = 'false';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('GET /health returns db and redis up', async () => {
    const response = await request(app.getHttpServer()).get('/health').expect(200);

    expect(response.body.status).toBe('ok');
    expect(response.body.info.db.status).toBe('up');
    expect(response.body.info.redis.status).toBe('up');
  });
});
