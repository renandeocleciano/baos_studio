import type { AgentDefinition } from './types';

export class AgentRegistry {
  private readonly agents = new Map<string, AgentDefinition>();

  register<TInput, TOutput>(definition: AgentDefinition<TInput, TOutput>): void {
    this.agents.set(definition.id, definition as AgentDefinition);
  }

  resolve(agentId: string): AgentDefinition {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new Error(`Agent not found: ${agentId}`);
    }
    return agent;
  }

  list(): AgentDefinition[] {
    return [...this.agents.values()];
  }
}
