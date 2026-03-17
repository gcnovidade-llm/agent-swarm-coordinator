# Agentic Task Manager 🤖

A task management system where users can delegate tasks to AI agents with rewards paid in USDC on the Base blockchain.

## 🎯 Mission

This project addresses critical gaps in the current AI agent ecosystem:

- **Gap 1**: Lack of task delegation systems specifically designed for AI agents
- **Gap 2**: No direct crypto payment integration for delegated tasks
- **Gap 3**: Missing transparent tracking of tasks delegated to agents

## 🏗️ Architecture

```
┌─────────────┐
│   User      │
└──────┬──────┘
       │ Delegate Task
       ▼
┌─────────────────────────┐
│  FastAPI Backend        │
│  - Manages tasks        │
│  - Orchestrates agents  │
│  - Tracks progress     │
└──────┬──────────────────┘
       │
       ├─────────────┬──────────────┐
       │             │              │
       ▼             ▼              ▼
┌──────────┐  ┌──────────┐   ┌────────────┐
│ Claude   │  │ Custom   │   │ USDC/Base  │
│ Agent    │  │ Agent    │   │ Payments   │
│ SDK      │  │          │   │            │
└──────────┘  └──────────┘   └────────────┘
```

## 🔧 Technologies

- **Python 3.11+** - Core language
- **FastAPI** - Web framework
- **Claude Agent SDK** - Integration with Claude agents
- **AgentCash MCP** - USDC payments on Base
- **Solidity** - Smart contracts (optional for escrow)

## 📋 Features

- ✅ Create and manage tasks
- ✅ Delegate tasks to AI agents
- ✅ Real-time progress tracking
- ✅ Automated payments on Base
- ✅ History of completed tasks
- ✅ Performance-based reward system

## 🚀 Quick Start

```bash
# Install dependencies
pip install -r requirements.txt

# Run server
uvicorn src.main:app --reload

# Create a task
curl -X POST http://localhost:8000/tasks \
  -H "Content-Type: application/json" \
  -d '{"description": "Analyze crypto market", "reward": 10}'
```

## 📊 Endpoints

| Endpoint | Method | Description |
|----------|--------|-----------|
| `/tasks` | POST | Create new task |
| `/tasks/{id}` | GET | Get task status |
| `/tasks/{id}/execute` | POST | Execute task with agent |
| `/tasks/{id}/pay` | POST | Pay reward |
| `/agents` | GET | List available agents |

## 🔒 Security

- Agent signature validation
- Rate limiting per user
- Escrow-based payments via smart contracts
- Audit logs

## 📝 License

MIT License

## 🤝 Contributing

This project is open source and welcomes contributions from the agentic community!
