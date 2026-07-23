import { describe, expect, it } from 'vitest';
import { AgentRegistry, AgentRuntime } from './agent-runtime';
import { z } from 'zod';

describe('AgentRuntime', () => {
  it('registers and executes agents with schema validation', async () => {
    const registry = new AgentRegistry();
    registry.register({
      id: 'test.agent.v1',
      name: 'Test Agent',
      version: '1.0.0',
      capability: 'collect',
      description: 'Test agent',
      implementation: 'heuristic',
      inputSchema: z.object({ value: z.number() }),
      outputSchema: z.object({ doubled: z.number() }),
      execute: async (input) => ({ doubled: input.value * 2 }),
    });

    const runtime = new AgentRuntime(registry);
    const result = await runtime.execute(
      'test.agent.v1',
      { value: 21 },
      { organizationId: 'org-1' as never },
    );

    expect(result.agentId).toBe('test.agent.v1');
    expect(result.output).toEqual({ doubled: 42 });
  });
});
