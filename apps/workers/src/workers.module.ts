import { Module } from '@nestjs/common';
import { AppConfigModule } from './infrastructure/config/app-config.module';
import { DatabaseModule } from './infrastructure/database/database.module';
import { HealthModule } from './infrastructure/health/health.module';
import { ObservabilityModule } from './infrastructure/observability/observability.module';
import { ConsumersModule } from './consumers/consumers.module';

@Module({
  imports: [
    AppConfigModule,
    ObservabilityModule,
    DatabaseModule,
    HealthModule,
    ConsumersModule,
  ],
})
export class WorkersModule {}
