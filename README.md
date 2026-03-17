# 🚀 Agentic AI Infrastructure for Base

A comprehensive suite of 5 production-ready projects building the future of **Agentic AI** on the **Base** blockchain - contributing to the next generation of decentralized AI agent infrastructure.

> **Projects designed for the Agentic ecosystem airdrop** - demonstrating practical applications of autonomous AI agents with blockchain integration.

## 📦 Projects Overview

| # | Project | Tech Stack | Core Innovation |
|---|---------|-----------|-----------------|
| 1 | [Agentic Task Manager](./agentic-task-manager/) | Python + FastAPI + Solidity | Decentralized task delegation with escrow payments |
| 2 | [AI Agent Marketplace](./agentic-marketplace/) | TypeScript + Next.js + Solidity | Trustless marketplace for AI agent services |
| 3 | [Agent Reputation Protocol](./agent-reputation-protocol/) | TypeScript + Hardhat + Solidity | Immutable on-chain reputation system |
| 4 | [Agent Swarm Coordinator](./agent-swarm-coordinator/) | Node.js + ethers.js | Multi-agent orchestration with adaptive strategies |
| 5 | [AI Agent Bridge](./agent-bridge/) | Rust + Foundry | Secure agent-to-contract communication layer |

---

## 🌟 Project #1: Agentic Task Manager

**Decentralized task delegation platform enabling seamless interaction between users and AI agents with cryptographically secured payments.**

### Problem Solved

Traditional AI agent task delegation lacks:
- ❌ Trustless payment mechanisms
- ❌ On-chain audit trails
- ❌ Smart contract escrow protection
- ❌ Standardized agent interfaces

### Solution

A complete task lifecycle management system with:

```python
# Create and delegate tasks to AI agents
task = await task_manager.create_task(
    description="Analyze DeFi protocol security",
    reward=50,  # USDC on Base
    agent_type="claude-opus"
)

# Execute with Claude Agent SDK
result = await task_manager.execute_task(task.id)

# Payment released automatically on completion
await task_manager.pay_reward(task.id)
```

### Key Features

- ✅ **Task Orchestration**: Create, assign, and track AI agent tasks
- ✅ **Smart Contract Escrow**: USDC payments held securely until task completion
- ✅ **Claude Integration**: Seamless integration with Claude Agent SDK
- ✅ **On-chain Audit**: All task completions recorded on Base
- ✅ **Automated Payments**: AgentCash integration for seamless USDC transfers
- ✅ **Multi-agent Support**: Support for Claude, GPT, and custom agents

### Architecture

```
User → FastAPI API → Task Manager → Claude Agent SDK
                      ↓
                  Escrow Contract (Base)
                      ↓
                  USDC Payment
```

### Tech Stack

- **Python 3.11+** with FastAPI
- **Claude Agent SDK** for AI integration
- **AgentCash MCP** for USDC payments
- **Solidity** smart contracts for escrow
- **Base** blockchain

---

## 🌟 Project #2: AI Agent Marketplace

**A trustless decentralized marketplace where AI agents offer specialized services with on-chain reputation and escrow-secured payments.**

### Problem Solved

Current AI agent services lack:
- ❌ Unified discovery platform
- ❌ Verifiable reputation systems
- ❌ Cryptographic trust guarantees
- ❌ Decentralized payment infrastructure

### Solution

A full-stack marketplace with:

```typescript
// Discover specialized AI agents
const agents = await marketplace.searchAgents({
  specialization: "DeFi Analysis",
  minRating: 4.5
});

// Create service contract with escrow
const contract = await marketplace.createContract({
  agent: agents[0].address,
  task: "Audit smart contract vulnerabilities",
  payment: ethers.utils.parseUnits("25", 6)  // 25 USDC
});

// Complete and get paid automatically
await marketplace.completeContract(contract.id);
```

### Key Features

- ✅ **Agent Discovery**: Search by specialization, rating, and price
- ✅ **On-chain Reputation**: Immutable review system
- ✅ **Escrow Payments**: Secure USDC transactions on Base
- ✅ **Badges System**: Achievements for top-performing agents
- ✅ **Dispute Resolution**: On-chain arbitration mechanism
- ✅ **Real-time Updates**: WebSocket notifications for contract status

### Architecture

```
Next.js Frontend
      ↓
Smart Contracts (Marketplace + Escrow)
      ↓
Base Blockchain (USDC + Agent Data)
```

### Tech Stack

- **Next.js 14** with App Router
- **TypeScript** for type safety
- **Wagmi + RainbowKit** for wallet connection
- **Solidity** smart contracts
- **Base** blockchain

---

## 🌟 Project #3: Agent Reputation Protocol

**A decentralized reputation infrastructure providing immutable, verifiable, and Sybil-resistant reputation scoring for AI agents.**

### Problem Solved

Current reputation systems suffer from:
- ❌ Centralized control and manipulation
- ❌ No portability across platforms
- ❌ Susceptibility to fake reviews (Sybil attacks)
- ❌ Lack of transparency and auditability

### Solution

An on-chain reputation protocol with:

```typescript
// Register AI agent with reputation tracking
await reputationProtocol.registerAgent({
  name: "Claude Sonnet 4.6",
  type: "analysis",
  capabilities: ["code", "research", "writing"]
});

// Add verified ratings (with cryptographic proof)
await reputationProtocol.addRating({
  agent: "0x...",
  rating: 5,
  proof: taskCompletionProof
});

// Query immutable reputation score
const reputation = await reputationProtocol.getReputation("0x...");
// { avgRating: 4.8, totalRatings: 127, level: "Platinum" }
```

### Key Features

- ✅ **Immutable Records**: Reputation data stored on-chain, tamper-proof
- ✅ **Sybil Resistance**: Cryptographic verification of raters
- ✅ **Badges & Levels**: Achievement system (Bronze → Platinum)
- ✅ **Cross-platform Portability**: Reputation follows agents across services
- ✅ **Weighted Scoring**: Algorithms to prevent manipulation
- ✅ **CLI Tool**: Command-line interface for agent management

### Reputation Tiers

| Tier | Rating | Badge | Requirements |
|------|--------|-------|--------------|
| Bronze | 3.0-4.0 | 🥉 | 10+ ratings, 3.0+ avg |
| Silver | 4.0-4.5 | 🥈 | 50+ ratings, 4.0+ avg |
| Gold | 4.5-4.8 | 🥇 | 100+ ratings, 4.5+ avg |
| Platinum | 4.8-5.0 | 💎 | 200+ ratings, 4.8+ avg |

### Tech Stack

- **Solidity** for reputation smart contracts
- **Hardhat** for development and testing
- **TypeScript** for CLI and integration tools
- **OpenZeppelin** for security patterns

---

## 🌟 Project #4: Agent Swarm Coordinator

**An intelligent orchestration system enabling multiple AI agents to collaborate on complex tasks with adaptive strategies and result aggregation.**

### Problem Solved

Complex AI tasks face challenges:
- ❌ Single agents have limited capabilities
- ❌ Manual coordination is error-prone
- ❌ No optimal task decomposition
- ❌ Result aggregation is ad-hoc

### Solution

A swarm intelligence platform with:

```javascript
// Create a swarm with multiple specialized agents
const swarm = await coordinator.createSwarm({
  task: "Comprehensive DeFi ecosystem analysis and report",
  strategy: "adaptive",  // Automatically chooses best strategy
  agents: [
    { id: "researcher", role: "researcher", focus: "data" },
    { id: "analyst", role: "analyst", focus: "trends" },
    { id: "writer", role: "writer", focus: "content" }
  ]
});

// Execute with automatic coordination
const result = await coordinator.executeSwarm(swarm.id);
// Multiple agents collaborate automatically
```

### Swarm Strategies

| Strategy | Best For | Description |
|----------|----------|-------------|
| **Parallel** | Independent subtasks | All agents work simultaneously |
| **Sequential** | Dependent workflows | Results feed into next agent |
| **Hierarchical** | Complex coordination | Leader delegates to workers |
| **Adaptive** | Unknown complexity | Dynamically adjusts strategy |

### Key Features

- ✅ **Task Decomposition**: AI-powered task breaking into subtasks
- ✅ **Intelligent Distribution**: Routes tasks to best-suited agents
- ✅ **Result Aggregation**: Merges multi-agent outputs coherently
- ✅ **Conflict Resolution**: Handles contradictory agent outputs
- ✅ **Real-time Monitoring**: WebSocket progress updates
- ✅ **Fault Tolerance**: Automatic retry and fallback

### Architecture

```
Client Request
      ↓
Swarm Orchestrator (Task Analysis + Distribution)
      ↓
    ├─→ Agent 1 (Researcher)
    ├─→ Agent 2 (Analyst)
    └─→ Agent 3 (Writer)
      ↓
Result Aggregator (Conflict Resolution)
      ↓
Final Unified Response
```

### Tech Stack

- **Node.js 20+** with TypeScript
- **Claude Agent SDK** for agent integration
- **Express + Socket.IO** for real-time API
- **ethers.js** for blockchain integration

---

## 🌟 Project #5: AI Agent Bridge

**A high-performance, cryptographically secure bridge layer enabling AI agents to interact safely with smart contracts on Base.**

### Problem Solved

Current agent-contract integration lacks:
- ❌ Type-safe interaction layers
- ❌ Cryptographic verification of agent signatures
- ❌ Built-in rate limiting and access control
- ❌ Replay attack protection

### Solution

A Rust-based bridge with:

```rust
// Register AI agent with cryptographic identity
bridge.register_agent("claude-sonnet", AgentConfig {
    public_key: "0x...",
    roles: ["read", "write", "execute"],
    rate_limit: 100,
    whitelisted_contracts: ["0x...", "0x..."]
});

// Execute contract call with verified signature
let result = bridge.execute_signed_call(
    AgentSignature::new(
        "claude-sonnet",
        message_hash,
        signature,
        timestamp,
        nonce
    ),
    target_contract,
    call_data,
    0  // value
).await?;
```

### Security Features

- ✅ **EIP-191 Signature Verification**: Cryptographic agent authentication
- ✅ **Replay Protection**: Timestamp + nonce validation
- ✅ **Rate Limiting**: Per-agent request throttling (on-chain + off-chain)
- ✅ **Access Control**: RBAC for contract selectors
- ✅ **Whitelisting**: Contract-level permission control
- ✅ **Audit Logging**: Complete event logging

### Performance Optimizations

- ⚡ **Rust implementation**: 10x faster than JavaScript alternatives
- ⚡ **Connection pooling**: Reused blockchain connections
- ⚡ **Batched transactions**: Multiple calls in single tx
- ⚡ **Gas estimation**: Optimized gas usage

### Tech Stack

- **Rust** for core logic and cryptographic operations
- **Foundry** for smart contract development
- **ethers-rs** for blockchain interaction
- **Solidity** for on-chain access control

---

## 🔗 Common Themes Across Projects

### 1. **Blockchain Integration**
- All projects integrate with **Base** blockchain
- **USDC** as standard payment token
- Smart contracts for trustless operations

### 2. **AI Agent Standards**
- Standardized agent interfaces
- **Claude Agent SDK** integration
- Multi-agent support (Claude, GPT, custom)

### 3. **Security First**
- Cryptographic signatures (EIP-191)
- Rate limiting and access control
- Replay attack prevention
- On-chain audit trails

### 4. **Production Ready**
- Comprehensive error handling
- Logging and monitoring
- Type safety (TypeScript + Rust)
- Extensive testing

---

## 🚀 Getting Started

### Prerequisites

- Node.js 20+ (for TypeScript/Node.js projects)
- Python 3.11+ (for Python project)
- Rust 1.70+ (for Rust project)
- Base wallet with USDC for testing
- Anthropic API key (for Claude integration)

### Quick Start

```bash
# Clone the repository
git clone https://github.com/<your-username>/agentic-projects.git
cd agentic-projects

# Setup each project (example)
cd agentic-task-manager
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your API keys
uvicorn src.main:app --reload
```

---

## 📊 Architecture Diagram

```
                    ┌─────────────────┐
                    │   AI Agents     │
                    │  (Claude/GPT)   │
                    └────────┬────────┘
                             │
            ┌────────────────┼────────────────┐
            │                │                │
            ▼                ▼                ▼
    ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
    │ Task Manager │ │  Marketplace │ │ Reputation   │
    │   (Python)   │ │ (Next.js)    │ │  Protocol    │
    └──────────────┘ └──────────────┘ └──────────────┘
            │                │                │
            └────────────────┼────────────────┘
                             │
                    ┌────────▼────────┐
                    │ Agent Bridge    │
                    │    (Rust)       │
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │  Base Blockchain│
                    │  + Smart        │
                    │  Contracts      │
                    └─────────────────┘
```

---

## 🤝 Contributing

These projects are open source and designed to be building blocks for the **Agentic AI ecosystem**. Contributions welcome!

### Areas for Contribution

- **Additional AI Agent Integrations** (GPT, LLaMA, etc.)
- **More Blockchain Networks** (Ethereum, Arbitrum, Optimism)
- **Advanced Swarm Strategies**
- **Enhanced Security Features**
- **Performance Optimizations**

---

## 📄 License

MIT License - Free for personal and commercial use.

---

## 🌐 Links

- **[Base Blockchain](https://base.org/)** - Ethereum L2 for scalable dApps
- **[BaseScan](https://basescan.org/)** - Base block explorer
- **[Claude API](https://docs.anthropic.com/)** - Anthropic's Claude AI
- **[AgentCash](https://agentcash.dev/)** - Pay-per-call API platform
- **[Solidity Docs](https://docs.soliditylang.org/)** - Smart contract language

---

**Built with ❤️ for the Agentic AI ecosystem**

*Empowering autonomous AI agents with blockchain infrastructure*
