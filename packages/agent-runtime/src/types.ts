import type { OrganizationId } from '@baos/shared';
import type { ZodTypeAny } from 'zod';

export type AgentCapability =
  | 'collect'
  | 'knowledge'
  | 'identity'
  | 'intelligence'
  | 'editorial'
  | 'art'
  | 'media'
  | 'publishing'
  | 'analytics';

export type AgentImplementation = 'llm' | 'heuristic' | 'hybrid';

export type ExecutionTrigger = 'api' | 'cli' | 'worker' | 'n8n' | 'cron' | 'workflow';

export interface AgentDefinitionMetadata {
  tags?: string[];
  avgLatencyMs?: number;
  avgCostUsd?: number;
  [key: string]: unknown;
}

export interface AgentRunContext {
  organizationId: OrganizationId;
  executionId?: string;
  stepId?: string;
  trigger?: ExecutionTrigger;
}

export interface AgentDefinition<TInput = unknown, TOutput = unknown> {
  id: string;
  name: string;
  version: string;
  capability: AgentCapability;
  description: string;
  implementation: AgentImplementation;
  inputSchema: ZodTypeAny;
  outputSchema: ZodTypeAny;
  metadata?: AgentDefinitionMetadata;
  execute: (input: TInput, context: AgentRunContext) => Promise<TOutput>;
}

export interface AgentExecutionResult<TOutput = unknown> {
  agentId: string;
  executionId?: string;
  output: TOutput;
}
