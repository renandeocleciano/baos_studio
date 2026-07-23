import type { ZodTypeAny } from 'zod';
import { AgentRegistry } from './agent-registry';
import type { AgentDefinition, AgentExecutionResult, AgentRunContext } from './types';

export class AgentRuntime {
  constructor(private readonly registry: AgentRegistry) {}

  async execute<TInput, TOutput>(
    agentId: string,
    input: TInput,
    context: AgentRunContext,
  ): Promise<AgentExecutionResult<TOutput>> {
    const definition = this.registry.resolve(agentId) as AgentDefinition<TInput, TOutput>;
    const parsedInput = (definition.inputSchema as ZodTypeAny).parse(input);
    const rawOutput = await definition.execute(parsedInput, context);
    const parsedOutput = (definition.outputSchema as ZodTypeAny).parse(rawOutput);

    return {
      agentId: definition.id,
      executionId: context.executionId,
      output: parsedOutput as TOutput,
    };
  }

  listAgents() {
    return this.registry.list();
  }
}

export { AgentRegistry };
