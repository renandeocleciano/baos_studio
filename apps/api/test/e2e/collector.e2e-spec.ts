import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module';

describe('Content Ingestion Engine (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.BAOS_NODE_ENV = 'test';
    process.env.BAOS_PORT = '3000';
    process.env.BAOS_DATABASE_URL =
      process.env.BAOS_DATABASE_URL ?? 'postgresql://baos:baos@localhost:5433/baos?schema=public';
    process.env.BAOS_REDIS_URL = process.env.BAOS_REDIS_URL ?? 'redis://localhost:6379';
    process.env.BAOS_LOG_LEVEL = 'silent';
    process.env.BAOS_LOG_PRETTY = 'false';
    process.env.BAOS_DEFAULT_ORGANIZATION_SLUG = 'default';
    process.env.BAOS_INGESTION_COLLECT_LIMIT = '2';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.setGlobalPrefix('api/v1', { exclude: ['health'] });
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('POST /api/v1/ingestion/collect ingests Formula1 news from HTML', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/ingestion/collect?source=formula1')
      .expect(200);

    expect(response.body.source).toBe('formula1');
    expect(response.body.fetched).toBeGreaterThan(0);
    expect(response.body.created).toBeGreaterThanOrEqual(0);
  }, 60_000);

  it('POST /api/v1/ingestion/collect does not duplicate items', async () => {
    const second = await request(app.getHttpServer())
      .post('/api/v1/ingestion/collect?source=formula1')
      .expect(200);

    expect(second.body.skipped).toBeGreaterThan(0);
    expect(second.body.created).toBe(0);
  }, 60_000);

  it('GET /api/v1/ingestion/contents lists normalized content items', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/ingestion/contents')
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.length).toBeGreaterThan(0);
    expect(response.body[0]).toMatchObject({
      source: 'formula1',
      sourceUrl: expect.any(String),
      title: expect.any(String),
      body: expect.any(String),
      rawContentId: expect.any(String),
    });
  });
});
