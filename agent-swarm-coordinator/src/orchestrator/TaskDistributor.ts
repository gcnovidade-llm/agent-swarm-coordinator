import { AgentManager } from '../agents/AgentManager';
import { Swarm } from '../types/Swarm';
import { logger } from '../utils/logger';

/**
 * TaskDistributor
 * Distribui subtarefas entre agentes baseado na estratégia
 */
export class TaskDistributor {
  private agentManager: AgentManager;

  constructor() {
    this.agentManager = new AgentManager();
  }

  /**
   * Executa em paralelo (todos os agentes simultaneamente)
   */
  async executeParallel(swarm: Swarm): Promise<any[]> {
    logger.info(`Executing parallel strategy for swarm ${swarm.id}`);

    const tasks = swarm.subtasks.length > 0 ? swarm.subtasks : [{ id: '1', description: swarm.task, dependencies: [] }];

    // Mapear subtarefas para agentes
    const agentAssignments = this.assignParallelTasks(tasks, swarm.agents);

    // Executar em paralelo
    const promises = agentAssignments.map(async (assignment) => {
      try {
        const result = await this.executeTask(assignment.agent, assignment.task);
        return {
          agentId: assignment.agent.id,
          task: assignment.task,
          result,
          success: true
        };
      } catch (error) {
        logger.error(`Error in parallel execution for agent ${assignment.agent.id}: ${error}`);
        return {
          agentId: assignment.agent.id,
          task: assignment.task,
          error: error instanceof Error ? error.message : 'Unknown error',
          success: false
        };
      }
    });

    return Promise.all(promises);
  }

  /**
   * Executa sequencialmente (um após o outro)
   */
  async executeSequential(swarm: Swarm): Promise<any[]> {
    logger.info(`Executing sequential strategy for swarm ${swarm.id}`);

    const tasks = swarm.subtasks.length > 0 ? swarm.subtasks : [{ id: '1', description: swarm.task, dependencies: [] }];
    const results: any[] = [];

    // Ordenar por dependências
    const sortedTasks = this.topologicalSort(tasks);

    for (const task of sortedTasks) {
      const agent = this.selectAgentForTask(task, swarm.agents, results);

      if (!agent) {
        logger.warn(`No suitable agent found for task ${task.id}`);
        continue;
      }

      logger.info(`Executing task ${task.id} with agent ${agent.id}`);

      try {
        const result = await this.executeTask(agent, task);
        results.push({
          agentId: agent.id,
          task,
          result,
          success: true
        });

        // Passar resultado para próximas tarefas
        if (task.dependencies.length > 0) {
          logger.info(`Task ${task.id} completed, passing result to dependent tasks`);
        }

      } catch (error) {
        logger.error(`Error executing task ${task.id}: ${error}`);
        results.push({
          agentId: agent.id,
          task,
          error: error instanceof Error ? error.message : 'Unknown error',
          success: false
        });
      }
    }

    return results;
  }

  /**
   * Executa de forma hierárquica (coordenador + workers)
   */
  async executeHierarchical(swarm: Swarm): Promise<any[]> {
    logger.info(`Executing hierarchical strategy for swarm ${swarm.id}`);

    // Encontrar agente coordenador
    const leader = swarm.agents.find(a => a.role === 'leader' || a.priority === 1);
    if (!leader) {
      throw new Error('No leader agent found for hierarchical strategy');
    }

    const workers = swarm.agents.filter(a => a.id !== leader.id);
    const results: any[] = [];

    // Coordenador define subtarefas e coordena workers
    logger.info(`Leader agent ${leader.id} coordinating ${workers.length} workers`);

    // Coordenador delega subtarefas
    for (const worker of workers) {
      const task = swarm.subtasks.find(t =>
        t.requiredCapabilities.some(cap => worker.capabilities.includes(cap))
      );

      if (task) {
        try {
          const result = await this.executeTask(worker, task);
          results.push({
            agentId: worker.id,
            task,
            result,
            success: true
          });
        } catch (error) {
          logger.error(`Worker ${worker.id} failed: ${error}`);
        }
      }
    }

    // Coordenador agrega resultados
    const aggregationPrompt = this.buildAggregationPrompt(swarm.task, results);
    const finalResult = await this.executeTask(leader, {
      id: 'aggregation',
      description: aggregationPrompt,
      dependencies: []
    });

    results.push({
      agentId: leader.id,
      task: { id: 'aggregation', description: 'Aggregating results' },
      result: finalResult,
      success: true,
      isAggregation: true
    });

    return results;
  }

  /**
   * Executa adaptativamente (ajusta estratégia durante execução)
   */
  async executeAdaptive(swarm: Swarm): Promise<any[]> {
    logger.info(`Executing adaptive strategy for swarm ${swarm.id}`);

    const tasks = swarm.subtasks.length > 0 ? swarm.subtasks : [{ id: '1', description: swarm.task, dependencies: [] }];
    const results: any[] = [];

    // Começar com paralelo para tarefas independentes
    const independentTasks = tasks.filter(t => t.dependencies.length === 0);
    const dependentTasks = tasks.filter(t => t.dependencies.length > 0);

    if (independentTasks.length > 1 && dependentTasks.length > 0) {
      // Mistura: paralelo para independentes, sequencial para dependentes
      logger.info(`Adaptive: ${independentTasks.length} parallel tasks, ${dependentTasks.length} sequential tasks`);

      // Executar independentes em paralelo
      const parallelAssignments = this.assignParallelTasks(independentTasks, swarm.agents);
      const parallelResults = await Promise.all(
        parallelAssignments.map(a => this.executeTask(a.agent, a.task).catch(e => e))
      );

      results.push(...parallelResults.map((r, i) => ({
        agentId: parallelAssignments[i].agent.id,
        task: parallelAssignments[i].task,
        result: r,
        success: !(r instanceof Error)
      })));

      // Executar dependentes sequencialmente
      const sortedDependent = this.topologicalSort(dependentTasks);
      for (const task of sortedDependent) {
        const agent = this.selectAgentForTask(task, swarm.agents, results);
        if (agent) {
          const result = await this.executeTask(agent, task);
          results.push({
            agentId: agent.id,
            task,
            result,
            success: true
          });
        }
      }
    } else if (tasks.length > 0) {
      // Fallback para sequencial
      return this.executeSequential(swarm);
    } else {
      // Tarefa única
      const agent = swarm.agents[0];
      const result = await this.executeTask(agent, { id: '1', description: swarm.task, dependencies: [] });
      return [{
        agentId: agent.id,
        task: { id: '1', description: swarm.task, dependencies: [] },
        result,
        success: true
      }];
    }

    return results;
  }

  /**
   * Executa uma tarefa com um agente
   */
  private async executeTask(agent: any, task: any): Promise<any> {
    return this.agentManager.executeTask(agent.id, task.description);
  }

  /**
   * Atribui tarefas em paralelo para agentes
   */
  private assignParallelTasks(tasks: any[], agents: any[]): Array<{ agent: any; task: any }> {
    const assignments: Array<{ agent: any; task: any }> = [];

    for (let i = 0; i < tasks.length; i++) {
      const task = tasks[i];
      const agent = agents[i % agents.length];
      assignments.push({ agent, task });
    }

    return assignments;
  }

  /**
   * Seleciona o melhor agente para uma tarefa
   */
  private selectAgentForTask(task: any, agents: any[], previousResults: any[]): any {
    // Filtrar agentes com capacidades adequadas
    const suitableAgents = agents.filter(agent =>
      agent.capabilities.some(cap => task.requiredCapabilities.includes(cap))
    );

    if (suitableAgents.length === 0) {
      return agents[0]; // Fallback para primeiro agente
    }

    // Selecionar agente menos usado
    const agentUsage = new Map<string, number>();
    for (const agent of agents) {
      agentUsage.set(agent.id, previousResults.filter(r => r.agentId === agent.id).length);
    }

    suitableAgents.sort((a, b) => agentUsage.get(a.id)! - agentUsage.get(b.id)!);

    return suitableAgents[0];
  }

  /**
   * Ordenação topológica para dependências
   */
  private topologicalSort(tasks: any[]): any[] {
    const sorted: any[] = [];
    const visited = new Set<string>();
    const visiting = new Set<string>();

    const visit = (taskId: string) => {
      if (visiting.has(taskId)) {
        throw new Error('Cyclic dependency detected');
      }
      if (visited.has(taskId)) {
        return;
      }

      visiting.add(taskId);

      const task = tasks.find(t => t.id === taskId);
      if (task) {
        for (const depId of task.dependencies) {
          visit(depId);
        }
        sorted.push(task);
        visited.add(taskId);
      }

      visiting.delete(taskId);
    };

    for (const task of tasks) {
      visit(task.id);
    }

    return sorted;
  }

  /**
   * Constrói prompt para agregação de resultados
   */
  private buildAggregationPrompt(originalTask: string, results: any[]): string {
    return `Original task: ${originalTask}

Subtask results:
${results.map((r, i) => `
Task ${i + 1}: ${r.task.description}
Result: ${JSON.stringify(r.result, null, 2)}
`).join('\n')}

Please aggregate these results into a comprehensive response that addresses the original task.`;
  }
}
