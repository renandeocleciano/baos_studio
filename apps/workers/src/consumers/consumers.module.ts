import { Module } from '@nestjs/common';
import { ExecutionRepository } from '../modules/execution/execution.repository';
import { IngestionModule } from '../modules/ingestion/ingestion.module';
import {
  AgentRuntimeService,
  WorkerConsumersService,
} from './worker-consumers.service';

@Module({
  imports: [IngestionModule],
  providers: [ExecutionRepository, AgentRuntimeService, WorkerConsumersService],
})
export class ConsumersModule {}
