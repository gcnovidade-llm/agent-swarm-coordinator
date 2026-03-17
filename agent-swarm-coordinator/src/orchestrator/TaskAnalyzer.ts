import Anthropic from 'anthropic';
import { logger } from '../utils/logger';

interface TaskAnalysis {
  complexity: 'low' | 'medium' | 'high' | 'very_high';
  estimatedDuration: number; // em segundos
  requiredCapabilities: string[];
  suggestedAgents: number;
  canDecompose: boolean;
}

interface Subtask {
  id: string;
  description: string;
  dependencies: string[];
  requiredCapabilities: string[];
  estimatedDuration: number;
}

/**
 * TaskAnalyzer
 * Analisa tarefas e determina complexidade, duração e decomposição
 */
export class TaskAnalyzer {
  private anthropic: Anthropic;

  constructor() {
    this.anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY
    });
  }

  /**
   * Analisa uma tarefa
   */
  async analyze(task: string): Promise<TaskAnalysis> {
    logger.info(`Analyzing task: ${task.substring(0, 50)}...`);

    try {
      const message = await this.anthropic.messages.create({
        model: "claude-sonnet-4-6-20250514",
        max_tokens: 1024,
        messages: [
          {
            role: "user",
            content: `Analise esta tarefa e determine:
1. Complexidade (low, medium, high, very_high)
2. Duração estimada em segundos
3. Capacidades necessárias (ex: analysis, writing, code, research)
4. Número sugerido de agentes
5. Se pode ser decomposta em subtarefas

Responda em formato JSON válido:
{
  "complexity": "medium",
  "estimatedDuration": 300,
  "requiredCapabilities": ["analysis", "writing"],
  "suggestedAgents": 2,
  "canDecompose": true
}

Tarefa: ${task}`
          }
        ]
      });

      const content = message.content[0].text;
      const analysis = JSON.parse(content) as TaskAnalysis;

      logger.info(`Task analysis: complexity=${analysis.complexity}, agents=${analysis.suggestedAgents}`);

      return analysis;

    } catch (error) {
      logger.error(`Error analyzing task: ${error}`);
      // Fallback para análise simples
      return this.simpleAnalysis(task);
    }
  }

  /**
   * Decompõe tarefa em subtarefas
   */
  async decompose(task: string): Promise<Subtask[]> {
    logger.info(`Decomposing task: ${task.substring(0, 50)}...`);

    try {
      const message = await this.anthropic.messages.create({
        model: "claude-sonnet-4-6-20250514",
        max_tokens: 2048,
        messages: [
          {
            role: "user",
            content: `Decomponha esta tarefa em subtarefas gerenciáveis.

Para cada subtarefa, forneça:
- ID único (1, 2, 3...)
- Descrição clara
- IDs de subtarefas que devem ser completadas antes (array vazio se nenhuma)
- Capacidades necessárias
- Duração estimada em segundos

Responda em formato JSON válido:
[
  {
    "id": "1",
    "description": "Pesquisar dados",
    "dependencies": [],
    "requiredCapabilities": ["research"],
    "estimatedDuration": 120
  },
  {
    "id": "2",
    "description": "Analisar dados",
    "dependencies": ["1"],
    "requiredCapabilities": ["analysis"],
    "estimatedDuration": 180
  }
]

Tarefa: ${task}`
          }
        ]
      });

      const content = message.content[0].text;
      const subtasks = JSON.parse(content) as Subtask[];

      logger.info(`Task decomposed into ${subtasks.length} subtasks`);

      return subtasks;

    } catch (error) {
      logger.error(`Error decomposing task: ${error}`);
      // Fallback: subtarefa única
      return [{
        id: "1",
        description: task,
        dependencies: [],
        requiredCapabilities: [],
        estimatedDuration: 300
      }];
    }
  }

  /**
   * Análise simples sem IA (fallback)
   */
  private simpleAnalysis(task: string): TaskAnalysis {
    const words = task.split(' ').length;
    const complexity =
      words < 20 ? 'low' :
      words < 50 ? 'medium' :
      words < 100 ? 'high' : 'very_high';

    const estimatedDuration = Math.min(words * 2, 600);
    const requiredCapabilities = this.detectCapabilities(task);

    return {
      complexity,
      estimatedDuration,
      requiredCapabilities,
      suggestedAgents: complexity === 'high' || complexity === 'very_high' ? 2 : 1,
      canDecompose: words > 30
    };
  }

  /**
   * Detecta capacidades necessárias da tarefa
   */
  private detectCapabilities(task: string): string[] {
    const capabilities: string[] = [];
    const taskLower = task.toLowerCase();

    if (taskLower.includes('analyze') || taskLower.includes('analysis')) {
      capabilities.push('analysis');
    }
    if (taskLower.includes('write') || taskLower.includes('create') || taskLower.includes('draft')) {
      capabilities.push('writing');
    }
    if (taskLower.includes('code') || taskLower.includes('program') || taskLower.includes('develop')) {
      capabilities.push('code');
    }
    if (taskLower.includes('research') || taskLower.includes('find') || taskLower.includes('search')) {
      capabilities.push('research');
    }

    return capabilities.length > 0 ? capabilities : ['general'];
  }
}
