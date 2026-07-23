import { plainToInstance } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsString, Max, Min, validateSync } from 'class-validator';

class EnvironmentVariables {
  @IsIn(['development', 'production', 'test'])
  BAOS_NODE_ENV!: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  BAOS_WORKERS_PORT!: number;

  @IsString()
  @IsNotEmpty()
  BAOS_DATABASE_URL!: string;

  @IsString()
  @IsNotEmpty()
  BAOS_REDIS_URL!: string;

  @IsIn(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
  BAOS_LOG_LEVEL!: string;

  @IsIn(['true', 'false'])
  BAOS_LOG_PRETTY!: string;
}

export function validateEnvironment(config: Record<string, unknown>): EnvironmentVariables {
  const withDefaults: Record<string, unknown> = {
    BAOS_NODE_ENV: 'development',
    BAOS_WORKERS_PORT: 3001,
    BAOS_LOG_LEVEL: 'info',
    BAOS_LOG_PRETTY: 'true',
    ...config,
  };

  const validated = plainToInstance(EnvironmentVariables, withDefaults, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validated, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    throw new Error(`Environment validation failed:\n${errors.toString()}`);
  }

  return validated;
}
