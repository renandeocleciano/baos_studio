const API_URL = process.env.BAOS_API_URL ?? 'http://localhost:3000';

async function main(): Promise<void> {
  const response = await fetch(`${API_URL}/health`);
  const body = (await response.json()) as {
    status?: string;
    info?: Record<string, { status: string }>;
  };

  if (!response.ok) {
    console.error('Health check failed:', response.status, body);
    process.exit(1);
  }

  const dbStatus = body.info?.db?.status;
  const redisStatus = body.info?.redis?.status;

  if (body.status !== 'ok' || dbStatus !== 'up' || redisStatus !== 'up') {
    console.error('Health check unhealthy:', JSON.stringify(body, null, 2));
    process.exit(1);
  }

  console.log(`OK — ${API_URL}/health (db: up, redis: up)`);
}

main().catch((error: unknown) => {
  console.error('Smoke test error:', error);
  process.exit(1);
});
