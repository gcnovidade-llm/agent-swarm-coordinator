import Anthropic from 'anthropic';
import { logger } from '../utils/logger';

interface Agent {
  id: string;
  name: string;
  type: 'claude' | 'custom' | 'external';
  model?: string;
  capabilities: string[];
  endpoint?: string;
  maxConcurrentTasks: number;
  priority: number;
  role?: string;
}

interface AgentState {
  agent: Agent;
  activeTasks: number;
  totalTasks: number;
  successCount: number;
  failureCount: number;
  lastUsed: number;
}

/**
 * AgentManager
 * Gerencia ciclo de vida de agentes
 */
export class AgentManager {
  private anthropic: Anthropic;
  private agents: Map<string, AgentState> = new Map();

  constructor() {
    this.anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY
    });
  }

  /**
   * Inicializa um agente
   */
  async initializeAgent(agent: Agent): Promise<void> {
    if (this.agents.has(agent.id)) {
      logger.warn(`Agent ${agent.id} already initialized`);
      return;
    }

    this.agents.set(agent.id, {
      agent,
      activeTasks: 0,
      totalTasks: 0,
      successCount: 0,
      failureCount: 0,
      lastUsed: 0
    });

    logger.info(`Agent ${agent.id} initialized: ${agent.name}`);
  }

  /**
   * Executa uma tarefa com um agente
   */
  async executeTask(agentId: string, task: string): Promise<any> {
    const agentState = this.agents.get(agentId);
    if (!agentState) {
      throw new Error(`Agent ${agentId} not found`);
    }

    const { agent } = agentState;

    // Verificar limite de tarefas concorrentes
    if (agentState.activeTasks >= agent.maxConcurrentTasks) {
      throw new Error(`Agent ${agentId} has reached max concurrent tasks`);
    }

    agentState.activeTasks++;
    agentState.totalTasks++;

    logger.info(`Executing task with agent ${agentId}: ${task.substring(0, 50)}...`);

    try {
      let result: any;

      switch (agent.type) {
        case 'claude':
          result = await this.executeClaudeTask(agent, task);
          break;
        case 'custom':
          result = await this.executeCustomTask(agent, task);
          break;
        case 'external':
          result = await this.executeExternalTask(agent, task);
          break;
        default:
          throw new Error(`Unknown agent type: ${agent.type}`);
      }

      agentState.successCount++;
      agentState.lastUsed = Date.now();

      logger.info(`Task completed successfully by agent ${agentId}`);

      return result;

    } catch (error) {
      agentState.failureCount++;
      logger.error(`Task failed for agent ${agentId}: ${error}`);
      throw error;
    } finally {
      agentState.activeTasks--;
    }
  }

  /**
   * Executa tarefa com Claude
   */
  private async executeClaudeTask(agent: Agent, task: string): Promise<any> {
    const model = agent.model || 'claude-sonnet-4-6-20250514';

    const message = await this.anthropic.messages.create({
      model,
      max_tokens: 4096,
      messages: [
        {
          role: 'user',
          content: task
        }
      ]
    });

    return message.content[0].text;
  }

  /**
   * Executa tarefa com agente custom
   */
  private async executeCustomTask(agent: Agent, task: string): Promise<any> {
    // Implementar lógica customizada do agente
    // Por padrão, usa Claude
    return this.executeClaudeTask(agent, task);
  }

  /**
   * Executa tarefa via API externa
   */
  private async executeExternalTask(agent: Agent, task: string): Promise<any> {
    if (!agent.endpoint) {
      throw new Error(`External agent ${agent.id} has no endpoint configured`);
    }

    const response = await fetch(agent.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ task })
    });

    if (!response.ok) {
      throw new Error(`External agent returned status ${response.status}`);
    }

    return response.json();
  }

  /**
   * Para um agente
   */
  async stopAgent(agentId: string): Promise<void> {
    const agentState = this.agents.get(agentId);
    if (!agentState) {
      throw new Error(`Agent ${agentId} not found`);
    }

    // Aguardar tarefas ativas completarem
    const maxWaitTime = 30000; // 30 segundos
    const startTime = Date.now();

    while (agentState.activeTasks > 0 && (Date.now() - startTime) < maxWaitTime) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    if (agentState.activeTasks > 0) {
      logger.warn(`Agent ${agentId} still has ${agentState.activeTasks} active tasks after timeout`);
    }

    logger.info(`Agent ${agentId} stopped`);
  }

  /**
   * Obtém estatísticas de um agente
   */
  getAgentStats(agentId: string): AgentState | undefined {
    return this.agents.get(agentId);
  }

  /**
   * Lista todos os agentes
   */
  listAgents(): AgentState[] {
    return Array.from(this.agents.values());
  }

  /**
   * Obtém agente disponível
   */
  getAvailableAgent(capabilities?: string[]): Agent | undefined {
    for (const agentState of this.agents.values()) {
      const { agent, activeTasks } = agentState;

      // Verificar disponibilidade
      if (activeTasks >= agent.maxConcurrentTasks) {
        continue;
      }

      // Verificar capacidades se especificadas
      if (capabilities && capabilities.length > 0) {
        const hasCapability = capabilities.some(cap =>
          agent.capabilities.includes(cap)
        );
        if (!hasCapability) {
          continue;
        }
      }

      return agent;
    }

    return undefined;
  }

  /**
   * Limpa agentes não utilizados
   */
  cleanup(maxIdleTime: number = 3600000): void {
    const now = Date.now();
    const toRemove: string[] = [];

    for (const [id, state] of this.agents) {
      const idleTime = now - state.lastUsed;
      if (idleTime > maxIdleTime && state.activeTasks === 0) {
        toRemove.push(id);
      }
    }

    for (const id of toRemove) {
      this.agents.delete(id);
      logger.info(`Removed idle agent ${id}`);
    }
  }
}
