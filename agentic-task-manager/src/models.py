from pydantic import BaseModel, Field
from typing import Optional, Literal
from datetime import datetime
from enum import Enum

class TaskStatus(str, Enum):
    PENDING = "pending"
    ASSIGNED = "assigned"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    FAILED = "failed"
    PAID = "paid"

class AgentType(str, Enum):
    CLAUDE = "claude"
    GPT = "gpt"
    CUSTOM = "custom"

class TaskCreate(BaseModel):
    description: str = Field(..., description="Descrição da tarefa")
    reward: float = Field(..., gt=0, description="Recompensa em USDC")
    deadline: Optional[datetime] = Field(None, description="Deadline da tarefa")
    agent_type: AgentType = Field(default=AgentType.CLAUDE, description="Tipo de agente preferido")
    priority: Literal["low", "medium", "high"] = Field(default="medium", description="Prioridade da tarefa")

class TaskResponse(BaseModel):
    id: str
    description: str
    reward: float
    status: TaskStatus
    created_at: datetime
    assigned_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    agent_id: Optional[str] = None
    result: Optional[str] = None
    transaction_hash: Optional[str] = None

class AgentInfo(BaseModel):
    id: str
    name: str
    type: AgentType
    capabilities: list[str]
    cost_per_task: float
    success_rate: float
    available: bool

class PaymentResponse(BaseModel):
    success: bool
    transaction_hash: Optional[str] = None
    amount: float
    error: Optional[str] = None
