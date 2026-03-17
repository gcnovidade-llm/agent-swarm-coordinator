import pytest
from src.task_manager import TaskManager
from src.models import TaskCreate, TaskStatus, AgentType
from datetime import datetime

@pytest.fixture
def task_manager():
    return TaskManager()

@pytest.fixture
def sample_task():
    return TaskCreate(
        description="Analisar tendências do mercado cripto",
        reward=10.0,
        agent_type=AgentType.CLAUDE,
        priority="high"
    )

def test_create_task(task_manager, sample_task):
    """Testa criação de tarefa"""
    task = task_manager.create_task(sample_task)

    assert task.id is not None
    assert task.description == sample_task.description
    assert task.reward == sample_task.reward
    assert task.status == TaskStatus.PENDING
    assert task.created_at is not None

def test_get_task(task_manager, sample_task):
    """Testa obtenção de tarefa"""
    created_task = task_manager.create_task(sample_task)
    retrieved_task = task_manager.get_task(created_task.id)

    assert retrieved_task.id == created_task.id
    assert retrieved_task.description == created_task.description

def test_get_all_tasks(task_manager, sample_task):
    """Testa listagem de todas as tarefas"""
    task_manager.create_task(sample_task)
    task_manager.create_task(TaskCreate(
        description="Outra tarefa",
        reward=5.0
    ))

    tasks = task_manager.get_all_tasks()
    assert len(tasks) == 2

def test_assign_task_to_agent(task_manager, sample_task):
    """Testa atribuição de tarefa a agente"""
    task = task_manager.create_task(sample_task)
    assigned_task = task_manager.assign_task_to_agent(task.id)

    assert assigned_task.status == TaskStatus.ASSIGNED
    assert assigned_task.agent_id is not None
    assert assigned_task.assigned_at is not None

def test_assign_nonexistent_task(task_manager):
    """Testa atribuição de tarefa inexistente"""
    result = task_manager.assign_task_to_agent("invalid_id")
    assert result is None

def test_get_agents(task_manager):
    """Testa listagem de agentes"""
    agents = task_manager.get_agents()
    assert len(agents) > 0
    assert all("id" in agent and "name" in agent for agent in agents)

if __name__ == "__main__":
    pytest.main([__file__, "-v"])
