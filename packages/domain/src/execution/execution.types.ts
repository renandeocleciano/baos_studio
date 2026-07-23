export type ExecutionStatus =
  | 'pending'
  | 'queued'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type ExecutionTrigger = 'api' | 'cli' | 'worker' | 'n8n' | 'cron' | 'workflow';

export type ExecutionStepStatus = 'pending' | 'running' | 'completed' | 'failed' | 'skipped';

export type ExecutionArtifactType =
  | 'prompt'
  | 'response'
  | 'image'
  | 'video'
  | 'json'
  | 'log'
  | 'tokens'
  | 'cost'
  | 'other';

export interface CreateExecutionInput {
  organizationId: string;
  agentId: string;
  queueName: string;
  trigger: ExecutionTrigger;
  input: Record<string, unknown>;
}

export interface ExecutionProgress {
  id: string;
  organizationId: string;
  agentId: string | null;
  queueName: string | null;
  status: ExecutionStatus;
  trigger: ExecutionTrigger;
  input: Record<string, unknown>;
  output: Record<string, unknown> | null;
  error: string | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  steps: Array<{
    id: string;
    stepIndex: number;
    agentId: string;
    status: ExecutionStepStatus;
    error: string | null;
    startedAt: string | null;
    completedAt: string | null;
  }>;
}
