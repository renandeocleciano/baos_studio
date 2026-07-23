import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';
import type { WorkersRootConfig } from './config/configuration';
import { WorkersModule } from './workers.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(WorkersModule, {
    bufferLogs: true,
  });

  const logger = app.get(Logger);
  app.useLogger(logger);

  const configService = app.get(ConfigService<WorkersRootConfig, true>);
  const { port, nodeEnv } = configService.get('app', { infer: true });

  await app.listen(port);
  logger.log(`BAOS Workers listening on port ${port} (${nodeEnv})`, 'Bootstrap');
}

void bootstrap();
