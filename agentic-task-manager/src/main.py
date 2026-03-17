from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from src.models import TaskCreate, TaskResponse, PaymentResponse, AgentInfo
from src.task_manager import TaskManager
from src.payment_handler import PaymentHandler
import os

# Inicializar serviços
task_manager = TaskManager(anthropic_api_key=os.getenv("ANTHROPIC_API_KEY"))
payment_handler = PaymentHandler()

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("🚀 Agentic Task Manager iniciado!")
    yield
    # Shutdown
    print("👋 Agentic Task Manager encerrado!")

# Criar app FastAPI
app = FastAPI(
    title="Agentic Task Manager",
    description="Sistema de delegação de tarefas para agentes de IA com pagamentos na Base",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Health check
@app.get("/health")
async def health_check():
    """Verifica saúde do serviço"""
    return {
        "status": "healthy",
        "base_connected": payment_handler.validate_connection(),
        "tasks_count": len(task_manager.get_all_tasks()),
        "agents_available": len(task_manager.get_agents())
    }

# Endpoints de Tarefas
@app.post("/tasks", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
async def create_task(task: TaskCreate):
    """Cria uma nova tarefa para delegação a um agente de IA"""
    try:
        new_task = task_manager.create_task(task)
        return new_task
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erro ao criar tarefa: {str(e)}"
        )

@app.get("/tasks", response_model=list[TaskResponse])
async def list_tasks():
    """Lista todas as tarefas"""
    return task_manager.get_all_tasks()

@app.get("/tasks/{task_id}", response_model=TaskResponse)
async def get_task(task_id: str):
    """Obtém detalhes de uma tarefa específica"""
    task = task_manager.get_task(task_id)
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tarefa não encontrada"
        )
    return task

@app.post("/tasks/{task_id}/assign")
async def assign_task(task_id: str):
    """Atribui tarefa a um agente disponível"""
    task = task_manager.assign_task_to_agent(task_id)
    if not task:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Não foi possível atribuir tarefa (tarefa não existe ou já atribuída)"
        )
    return task

@app.post("/tasks/{task_id}/execute", response_model=TaskResponse)
async def execute_task(task_id: str):
    """Executa a tarefa usando o agente atribuído"""
    task = await task_manager.execute_task(task_id)
    if not task:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Não foi possível executar tarefa"
        )
    return task

@app.post("/tasks/{task_id}/pay", response_model=PaymentResponse)
async def pay_task(task_id: str):
    """Realiza pagamento da recompensa da tarefa"""
    task = task_manager.get_task(task_id)

    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tarefa não encontrada"
        )

    if task.status.value != "completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Tarefa precisa estar completada para pagamento"
        )

    # Realizar pagamento
    payment = payment_handler.make_payment(
        from_address="user_wallet",  # Na prática, viria do auth
        to_address="agent_wallet",  # Endereço do agente
        amount=task.reward
    )

    if payment.success:
        task_manager.mark_task_as_paid(task_id, payment.transaction_hash)

    return payment

# Endpoints de Agentes
@app.get("/agents", response_model=list[AgentInfo])
async def list_agents():
    """Lista todos os agentes de IA disponíveis"""
    agents = task_manager.get_agents()
    return [
        AgentInfo(
            id=a["id"],
            name=a["name"],
            type=a["type"],
            capabilities=a["capabilities"],
            cost_per_task=a["cost_per_task"],
            success_rate=a["success_rate"],
            available=a["available"]
        )
        for a in agents
    ]

@app.get("/agents/{agent_id}")
async def get_agent(agent_id: str):
    """Obtém detalhes de um agente específico"""
    agents = task_manager.get_agents()
    agent = next((a for a in agents if a["id"] == agent_id), None)

    if not agent:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Agente não encontrado"
        )

    return agent

# Endpoints de Pagamentos
@app.get("/payment/balance")
async def get_balance(address: str):
    """Obtém saldo de USDC de um endereço"""
    balance = payment_handler.get_balance(address)
    return {"address": address, "balance": balance}

@app.post("/payment/escrow")
async def create_escrow(task_id: str, reward: float, agent_address: str):
    """Cria contrato de escrow para pagamento condicional"""
    escrow_address = payment_handler.create_escrow_contract(task_id, reward, agent_address)

    if not escrow_address:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erro ao criar contrato de escrow"
        )

    return {"escrow_address": escrow_address, "task_id": task_id, "reward": reward}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
