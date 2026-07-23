import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import {
  appConfig,
  databaseConfig,
  formula1Config,
  ingestionConfig,
  knowledgeConfig,
  editorialConfig,
  llmConfig,
  logConfig,
  redisConfig,
  storageConfig,
} from '../../config/configuration';
import { validateEnvironment } from '../../config/env.validation';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: ['.env', '../../.env'],
      load: [
        appConfig,
        databaseConfig,
        redisConfig,
        logConfig,
        ingestionConfig,
        formula1Config,
        storageConfig,
        llmConfig,
        knowledgeConfig,
        editorialConfig,
      ],
      validate: validateEnvironment,
    }),
  ],
})
export class AppConfigModule {}
