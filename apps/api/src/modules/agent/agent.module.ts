import { Module } from '@nestjs/common';
import { AgentRegistry, AgentRuntime } from '@baos/agent-runtime';
import { ExecutionModule } from '../execution/execution.module';
import { IngestionModule } from '../ingestion/ingestion.module';
import { AgentBootstrapService } from './application/agent-bootstrap.service';

@Module({
  imports: [IngestionModule, ExecutionModule],
  providers: [
    AgentRegistry,
    {
      provide: AgentRuntime,
      useFactory: (registry: AgentRegistry) => new AgentRuntime(registry),
      inject: [AgentRegistry],
    },
    AgentBootstrapService,
  ],
  exports: [AgentRuntime, AgentRegistry, AgentBootstrapService],
})
export class AgentModule {}
