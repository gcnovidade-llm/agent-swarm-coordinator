# Agent Swarm Coordinator 🐝

An orchestration system for multiple AI agents working collaboratively on complex tasks on the Base blockchain.

## 🎯 Mission

This project addresses critical gaps:

- **Gap 1**: Lack of tools for coordinating multiple AI agents
- **Gap 2**: Complex tasks require collaboration from different specialists
- **Gap 3**: Intelligent distribution of subtasks is not automated
- **Gap 4**: Results from multiple agents are not aggregated efficiently

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────┐
│              Client requests task                   │
└──────────────────────┬──────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────┐
│          Swarm Orchestrator                          │
│  ┌──────────────────────────────────────────────┐  │
│  │  Task Analyzer                                │  │
│  │  - Analyzes task complexity                  │  │
│  │  - Identifies subtasks                       │  │
│  │  - Determines requirements                   │  │
│  └──────────────────────────────────────────────┘  │
│                         │                             │
│                         ▼                             │
│  ┌──────────────────────────────────────────────┐  │
│  │  Task Distributor                             │  │
│  │  - Distributes subtasks among agents        │  │
│  │  - Balances workload                        │  │
│  │  - Manages dependencies                      │  │
│  └──────────────────────────────────────────────┘  │
│                         │                             │
│                         ▼                             │
│  ┌──────────────────────────────────────────────┐  │
│  │  Result Aggregator                            │  │
│  │  - Aggregates results from agents          │  │
│  │  - Resolves conflicts                        │  │
│  │  - Generates final response                  │  │
│  └──────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
                         │
        ┌────────────────┼────────────────┐
        │                │                │
        ▼                ▼                ▼
┌────────────┐  ┌────────────┐  ┌────────────┐
│  Claude    │  │  Custom    │  │  External  │
│  Agent 1   │  │  Agent 2   │  │  Agent 3   │
│  Analyst   │  │  Writer    │  │  Coder     │
└────────────┘  └────────────┘  └────────────┘
```

## 🔧 Technologies

- **Node.js 20+** - Main runtime
- **TypeScript** - Type safety
- **ethers.js v6** - Base blockchain integration
- **Claude Agent SDK** - Claude agent integration
- **anthropic API** - Language model
- **express** - REST API
- **socket.io** - Real-time communication

## 📋 Features

### Core Features
- ✅ Automatic task complexity analysis
- ✅ Decomposition of complex tasks into subtasks
- ✅ Intelligent distribution among specialized agents
- ✅ Dynamic load balancing
- ✅ Aggregation of results from multiple agents
- ✅ Conflict resolution between agents
- ✅ Automatic retry and fallback
- ✅ Real-time monitoring

### Swarm Types
- **Parallel Swarm**: Multiple agents work simultaneously
- **Sequential Swarm**: Agents work sequentially
- **Hierarchical Swarm**: Multi-level coordination
- **Adaptive Swarm**: Dynamically adjusts strategy

### Supported Agents
- 🤖 Claude (Sonnet, Opus, Haiku)
- 🧠 Custom Agents
- 🔌 External APIs

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with your API keys

# Start server
npm start

# Or in development mode
npm run dev

# Execute a swarm
npm run exec -- --task "Analyze crypto market and write article"
```

## 📊 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-----------|
| `/swarm/create` | POST | Create new swarm |
| `/swarm/{id}` | GET | Get swarm status |
| `/swarm/{id}/execute` | POST | Execute swarm |
| `/swarm/{id}/results` | GET | Get results |
| `/agents` | GET | List available agents |
| `/agents/register` | POST | Register new agent |

## 💻 Usage Examples

### Example 1: Market Analysis + Writing

```javascript
const { SwarmCoordinator } = require('./src/orchestrator/SwarmCoordinator');

const coordinator = new SwarmCoordinator();

// Create swarm with multiple agents
const swarm = await coordinator.createSwarm({
  task: "Analyze crypto market trends and write an article",
  strategy: "sequential", // Sequential: first analysis, then writing
  agents: [
    {
      id: "claude-sonnet",
      type: "claude",
      role: "analyst",
      model: "claude-sonnet-4-6-20250514"
    },
    {
      id: "claude-opus",
      type: "claude",
      role: "writer",
      model: "claude-opus-4-6-20250514"
    }
  ]
});

// Execute
const result = await coordinator.executeSwarm(swarm.id);
console.log(result.finalOutput);
```

### Example 2: Parallel Research

```javascript
const swarm = await coordinator.createSwarm({
  task: "Research emerging technologies in 2026",
  strategy: "parallel",
  agents: [
    { id: "agent1", role: "researcher", focus: "AI" },
    { id: "agent2", role: "researcher", focus: "blockchain" },
    { id: "agent3", role: "researcher", focus: "quantum" }
  ]
});

// Three agents research in parallel
const results = await coordinator.executeSwarm(swarm.id);
// Results are automatically aggregated
```

### Example 3: Hierarchical Coordination

```javascript
const swarm = await coordinator.createSwarm({
  task: "Create a comprehensive report on DeFi",
  strategy: "hierarchical",
  structure: {
    leader: "manager", // Defines subtasks and coordinates
    workers: [
      { id: "researcher", role: "researcher" },
      { id: "analyst", role: "analyst" },
      { id: "writer", role: "writer" }
    ]
  }
});
```

## 🔧 Configuration

### Agent Configuration

```javascript
// config/agents.json
{
  "agents": [
    {
      "id": "claude-sonnet",
      "name": "Claude Sonnet",
      "type": "claude",
      "capabilities": ["analysis", "writing", "code"],
      "maxConcurrentTasks": 5,
      "priority": 1
    },
    {
      "id": "claude-opus",
      "name": "Claude Opus",
      "type": "claude",
      "capabilities": ["complex_reasoning", "analysis", "writing"],
      "maxConcurrentTasks": 3,
      "priority": 2
    },
    {
      "id": "custom-agent",
      "name": "Custom Agent",
      "type": "custom",
      "endpoint": "http://localhost:3001/api",
      "capabilities": ["specialized_task"],
      "maxConcurrentTasks": 10,
      "priority": 1
    }
  ]
}
```

### Strategy Configuration

```javascript
// config/strategies.json
{
  "strategies": {
    "parallel": {
      "description": "Agents work in parallel",
      "timeout": 300000,
      "retryAttempts": 2
    },
    "sequential": {
      "description": "Agents work sequentially",
      "timeout": 600000,
      "retryAttempts": 3
    },
    "hierarchical": {
      "description": "Multi-level coordination",
      "timeout": 900000,
      "retryAttempts": 3
    }
  }
}
```

## 🎯 Distribution Strategies

### 1. Parallel Strategy
- Multiple agents execute subtasks simultaneously
- Useful for independent research
- Faster for divisible tasks

### 2. Sequential Strategy
- Agents execute in order
- One agent's result feeds into the next
- Useful for pipeline processes

### 3. Hierarchical Strategy
- Leader agent coordinates others
- Dynamic and adaptive
- Useful for very complex tasks

### 4. Adaptive Strategy
- Automatically adjusts based on progress
- Balances between strategies
- More robust but slower

## 📊 Monitoring

### WebSocket Dashboard

Connect in real-time to track progress:

```javascript
const io = require('socket.io-client');
const socket = io('http://localhost:3000');

socket.on('swarm:progress', (data) => {
  console.log('Progress:', data);
});

socket.on('swarm:complete', (data) => {
  console.log('Result:', data.result);
});
```

### Available Metrics
- ⏱️ Execution time per agent
- 📊 Success rate
- 🔄 Number of retries
- 💰 Cost per agent
- 📈 Throughput

## 🔌 Blockchain Integration

### Payments on Base

```javascript
// Pay for swarm work
await swarmCoordinator.payForSwarm(swarmId, {
  paymentMethod: "base_usdc",
  amount: totalCost,
  escrowContract: "0x..."
});
```

### Execution Recording

```javascript
// Record execution on-chain for audit
await swarmCoordinator.recordExecutionOnChain(swarmId, {
  contract: "0x...",
  blockchain: "base"
});
```

## 🔒 Security

- ✅ Agent signature validation
- ✅ Rate limiting per user
- ✅ Input sanitization
- ✅ Audit logs
- ✅ Escrow-based payments

## 📝 Gaps Filled

1. **Multi-Agent Coordination**: Previously, multiple agents needed manual orchestration
2. **Intelligent Distribution**: Automatic load balancing system
3. **Result Aggregation**: Intelligent combination of multi-agent outputs
4. **Failure Recovery**: Automatic retry and fallback to alternative agents
5. **Scalability**: Supports dozens of agents working together

## 🧪 Testing

```bash
# Run unit tests
npm test

# Test with a real swarm
npm run test-swarm -- --task "Test task"

# Test blockchain integration
npm run test:base
```

## 🤝 Contributing

This project is open source and welcomes community contributions!

## 📄 License

MIT License
