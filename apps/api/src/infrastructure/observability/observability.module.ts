import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import type { LogConfig, RootConfig } from '../../config/configuration';

@Global()
@Module({
  imports: [
    LoggerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService<RootConfig, true>) => {
        const log = configService.get('log', { infer: true }) as LogConfig;
        const app = configService.get('app', { infer: true });

        return {
          pinoHttp: {
            level: log.level,
            transport:
              log.pretty && app.nodeEnv !== 'production'
                ? {
                    target: 'pino-pretty',
                    options: {
                      colorize: true,
                      singleLine: true,
                    },
                  }
                : undefined,
            autoLogging: {
              ignore: (req) => req.url === '/health',
            },
            customProps: () => ({
              service: 'baos-api',
            }),
            redact: {
              paths: ['req.headers.authorization', 'req.headers.cookie'],
              remove: true,
            },
          },
        };
      },
    }),
  ],
  exports: [LoggerModule],
})
export class ObservabilityModule {}
