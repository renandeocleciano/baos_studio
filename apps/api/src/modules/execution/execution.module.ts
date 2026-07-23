import { Module } from '@nestjs/common';
import { QueueModule } from '../../infrastructure/queue/queue.module';
import { ExecutionService } from './application/execution.service';
import { ExecutionRepository } from './infrastructure/execution.repository';
import { ExecutionController } from './presentation/execution.controller';

@Module({
  imports: [QueueModule],
  controllers: [ExecutionController],
  providers: [ExecutionRepository, ExecutionService],
  exports: [ExecutionRepository, ExecutionService],
})
export class ExecutionModule {}
