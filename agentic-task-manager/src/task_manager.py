import uuid
from datetime import datetime
from typing import Dict, Optional
from src.models import TaskCreate, TaskResponse, TaskStatus, AgentType
import anthropic

class TaskManager:
    def __init__(self, anthropic_api_key: Optional[str] = None):
        self.tasks: Dict[str, TaskResponse] = {}
        self.agents = self._initialize_agents()
        self.client = anthropic.Anthropic(api_key=anthropic_api_key) if anthropic_api_key else None

    def _initialize_agents(self) -> list:
        """Inicializa lista de agentes disponíveis"""
        return [
            {
                "id": "claude-sonnet-4-6",
                "name": "Claude Sonnet 4.6",
                "type": AgentType.CLAUDE,
                "capabilities": ["analysis", "writing", "code", "research"],
                "cost_per_task": 0.001,  # Custo base em USD
                "success_rate": 0.98,
                "available": True
            },
            {
                "id": "claude-opus-4-6",
                "name": "Claude Opus 4.6",
                "type": AgentType.CLAUDE,
                "capabilities": ["analysis", "writing", "code", "research", "complex_reasoning"],
                "cost_per_task": 0.015,
                "success_rate": 0.99,
                "available": True
            }
        ]

    def create_task(self, task: TaskCreate) -> TaskResponse:
        """Cria uma nova tarefa"""
        task_id = str(uuid.uuid4())
        new_task = TaskResponse(
            id=task_id,
            description=task.description,
            reward=task.reward,
            status=TaskStatus.PENDING,
            created_at=datetime.utcnow(),
            agent_id=None,
            result=None,
            transaction_hash=None
        )
        self.tasks[task_id] = new_task
        return new_task

    def get_task(self, task_id: str) -> Optional[TaskResponse]:
        """Obtém uma tarefa por ID"""
        return self.tasks.get(task_id)

    def get_all_tasks(self) -> list[TaskResponse]:
        """Lista todas as tarefas"""
        return list(self.tasks.values())

    def assign_task_to_agent(self, task_id: str, agent_type: AgentType = AgentType.CLAUDE) -> Optional[TaskResponse]:
        """Atribui tarefa a um agente"""
        task = self.tasks.get(task_id)
        if not task or task.status != TaskStatus.PENDING:
            return None

        # Encontrar agente disponível do tipo solicitado
        agent = next(
            (a for a in self.agents if a["type"] == agent_type and a["available"]),
            None
        )

        if not agent:
            return None

        task.status = TaskStatus.ASSIGNED
        task.agent_id = agent["id"]
        task.assigned_at = datetime.utcnow()

        return task

    async def execute_task(self, task_id: str) -> Optional[TaskResponse]:
        """Executa a tarefa usando o agente atribuído"""
        task = self.tasks.get(task_id)
        if not task or task.status != TaskStatus.ASSIGNED:
            return None

        if not self.client:
            task.status = TaskStatus.FAILED
            task.result = "Erro: Cliente Anthropic não configurado"
            return task

        try:
            task.status = TaskStatus.IN_PROGRESS

            # Simular execução com Claude
            message = self.client.messages.create(
                model="claude-sonnet-4-6-20250514",
                max_tokens=1024,
                messages=[
                    {"role": "user", "content": task.description}
                ]
            )

            result = message.content[0].text
            task.result = result
            task.status = TaskStatus.COMPLETED
            task.completed_at = datetime.utcnow()

            return task

        except Exception as e:
            task.status = TaskStatus.FAILED
            task.result = f"Erro na execução: {str(e)}"
            return task

    def mark_task_as_paid(self, task_id: str, transaction_hash: str) -> Optional[TaskResponse]:
        """Marca tarefa como paga"""
        task = self.tasks.get(task_id)
        if not task or task.status != TaskStatus.COMPLETED:
            return None

        task.status = TaskStatus.PAID
        task.transaction_hash = transaction_hash
        return task

    def get_agents(self) -> list[dict]:
        """Retorna lista de agentes disponíveis"""
        return self.agents
