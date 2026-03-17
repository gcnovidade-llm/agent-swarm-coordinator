/**
 * Tipos para o sistema de Swarm
 */

export interface Agent {
  id: string;
  name: string;
  type: 'claude' | 'custom' | 'external';
  model?: string;
  capabilities: string[];
  endpoint?: string;
  maxConcurrentTasks: number;
  priority: number;
  role?: 'leader' | 'worker' | 'analyzer' | 'writer' | 'researcher';
}

export interface Subtask {
  id: string;
  description: string;
  dependencies: string[];
  requiredCapabilities: string[];
  estimatedDuration: number;
}

export enum SwarmStatus {
  CREATED = 'created',
  RUNNING = 'running',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled'
}

export interface SwarmConfig {
  task: string;
  strategy: 'parallel' | 'sequential' | 'hierarchical' | 'adaptive';
  agents: Agent[];
  metadata?: Record<string, any>;
}

export interface Swarm {
  id: string;
  task: string;
  strategy: SwarmConfig['strategy'];
  agents: Agent[];
  status: SwarmStatus;
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  cancelledAt?: number;
  failedAt?: number;
  subtasks: Subtask[];
  results: any[];
  finalOutput?: any;
  error?: string;
  metadata: Record<string, any>;
}

export interface SwarmExecutionResult {
  swarmId: string;
  status: SwarmStatus;
  finalOutput: any;
  metadata: {
    duration: number;
    agentsUsed: number;
    subtasksCompleted: number;
  };
}

export interface TaskAnalysis {
  complexity: 'low' | 'medium' | 'high' | 'very_high';
  estimatedDuration: number;
  requiredCapabilities: string[];
  suggestedAgents: number;
  canDecompose: boolean;
}
