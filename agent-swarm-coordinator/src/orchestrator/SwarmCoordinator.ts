import { v4 as uuidv4 } from 'uuid';
import { TaskAnalyzer } from './TaskAnalyzer';
import { TaskDistributor } from './TaskDistributor';
import { ResultAggregator } from './ResultAggregator';
import { AgentManager } from '../agents/AgentManager';
import { SwarmConfig, Swarm, SwarmStatus } from '../types/Swarm';
import { logger } from '../utils/logger';

/**
 * SwarmCoordinator
 * Orquestra múltiplos agentes de IA trabalhando colaborativamente
 *
 * Lacunas preenchidas:
 * - Coordenação manual de múltiplos agentes
 * - Distribuição automática de subtarefas
 * - Agregação inteligente de resultados
 */
export class SwarmCoordinator {
  private taskAnalyzer: TaskAnalyzer;
  private taskDistributor: TaskDistributor;
  private resultAggregator: ResultAggregator;
  private agentManager: AgentManager;
  private activeSwarms: Map<string, Swarm> = new Map();

  constructor() {
    this.taskAnalyzer = new TaskAnalyzer();
    this.taskDistributor = new TaskDistributor();
    this.resultAggregator = new ResultAggregator();
    this.agentManager = new AgentManager();
  }

  /**
   * Cria um novo swarm de agentes
   */
  async createSwarm(config: SwarmConfig): Promise<Swarm> {
    const swarmId = uuidv4();
    const swarm: Swarm = {
      id: swarmId,
      task: config.task,
      strategy: config.strategy || 'adaptive',
      agents: config.agents,
      status: SwarmStatus.CREATED,
      createdAt: Date.now(),
      subtasks: [],
      results: [],
      metadata: config.metadata || {}
    };

    logger.info(`Creating swarm ${swarmId} for task: ${config.task.substring(0, 50)}...`);

    // Analisar tarefa
    const analysis = await this.taskAnalyzer.analyze(config.task);
    swarm.metadata = { ...swarm.metadata, ...analysis };

    // Decompor em subtarefas se necessário
    if (analysis.complexity === 'high' || analysis.complexity === 'very_high') {
      swarm.subtasks = await this.taskAnalyzer.decompose(config.task);
    }

    // Configurar agentes
    for (const agent of swarm.agents) {
      await this.agentManager.initializeAgent(agent);
    }

    this.activeSwarms.set(swarmId, swarm);

    logger.info(`Swarm ${swarmId} created with ${swarm.agents.length} agents`);
    return swarm;
  }

  /**
   * Executa um swarm
   */
  async executeSwarm(swarmId: string): Promise<any> {
    const swarm = this.activeSwarms.get(swarmId);
    if (!swarm) {
      throw new Error(`Swarm ${swarmId} not found`);
    }

    swarm.status = SwarmStatus.RUNNING;
    swarm.startedAt = Date.now();

    logger.info(`Executing swarm ${swarmId}`);

    try {
      switch (swarm.strategy) {
        case 'parallel':
          swarm.results = await this.taskDistributor.executeParallel(swarm);
          break;
        case 'sequential':
          swarm.results = await this.taskDistributor.executeSequential(swarm);
          break;
        case 'hierarchical':
          swarm.results = await this.taskDistributor.executeHierarchical(swarm);
          break;
        case 'adaptive':
          swarm.results = await this.taskDistributor.executeAdaptive(swarm);
          break;
        default:
          throw new Error(`Unknown strategy: ${swarm.strategy}`);
      }

      // Agregar resultados
      const aggregatedResult = await this.resultAggregator.aggregate(swarm.results);
      swarm.finalOutput = aggregatedResult;

      swarm.status = SwarmStatus.COMPLETED;
      swarm.completedAt = Date.now();

      logger.info(`Swarm ${swarmId} completed successfully`);

      return {
        swarmId,
        status: swarm.status,
        finalOutput: swarm.finalOutput,
        metadata: {
          duration: swarm.completedAt - (swarm.startedAt || 0),
          agentsUsed: swarm.agents.length,
          subtasksCompleted: swarm.subtasks.length
        }
      };

    } catch (error) {
      swarm.status = SwarmStatus.FAILED;
      swarm.error = error instanceof Error ? error.message : 'Unknown error';
      swarm.failedAt = Date.now();

      logger.error(`Swarm ${swarmId} failed: ${swarm.error}`);

      throw error;
    }
  }

  /**
   * Obtém status de um swarm
   */
  getSwarmStatus(swarmId: string): Swarm | undefined {
    return this.activeSwarms.get(swarmId);
  }

  /**
   * Lista todos os swarms ativos
   */
  listActiveSwarms(): Swarm[] {
    return Array.from(this.activeSwarms.values());
  }

  /**
   * Cancela um swarm em execução
   */
  async cancelSwarm(swarmId: string): Promise<void> {
    const swarm = this.activeSwarms.get(swarmId);
    if (!swarm) {
      throw new Error(`Swarm ${swarmId} not found`);
    }

    // Parar todos os agentes
    for (const agent of swarm.agents) {
      await this.agentManager.stopAgent(agent.id);
    }

    swarm.status = SwarmStatus.CANCELLED;
    swarm.cancelledAt = Date.now();

    logger.info(`Swarm ${swarmId} cancelled`);
  }

  /**
   * Limpa swarms antigos
   */
  cleanupOldSwarms(maxAgeMs: number = 24 * 60 * 60 * 1000): void {
    const now = Date.now();
    const toDelete: string[] = [];

    for (const [id, swarm] of this.activeSwarms) {
      const age = now - swarm.createdAt;
      if (age > maxAgeMs) {
        toDelete.push(id);
      }
    }

    for (const id of toDelete) {
      this.activeSwarms.delete(id);
      logger.info(`Cleaned up old swarm ${id}`);
    }
  }
}
