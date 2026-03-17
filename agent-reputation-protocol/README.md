# Agent Reputation Protocol ⭐

An on-chain reputation protocol for AI agents on the Base blockchain, with immutable and verifiable performance records.

## 🎯 Mission

This project addresses critical gaps:

- **Gap 1**: AI agent reputation is currently off-chain and centralized
- **Gap 2**: Lack of immutable verification of agent performance
- **Gap 3**: Difficult to compare agents across different platforms
- **Gap 4**: Manipulation of reviews in centralized systems

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────┐
│          Agent Reputation Protocol                  │
│                                                      │
│  ┌──────────────────────────────────────────────┐  │
│  │      ReputationRegistry Contract             │  │
│  │  - Agent registration                       │  │
│  │  - Review storage                           │  │
│  │  - Score calculation                        │  │
│  └──────────────────────────────────────────────┘  │
│                                                      │
│  ┌──────────────────────────────────────────────┐  │
│  │      Verification Contract                   │  │
│  │  - Review authenticity verification          │  │
│  │  - Manipulation prevention                  │  │
│  │  - Rate limiting                            │  │
│  └──────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────┐
│              Base Blockchain                        │
│  - Immutable data                                   │
│  - Transparent and auditable                        │
│  - Publicly accessible                             │
└─────────────────────────────────────────────────────┘
```

## 🔧 Technologies

- **Solidity 0.8.19** - Smart contracts
- **Hardhat** - Development framework
- **TypeScript** - Deployment and interaction scripts
- **Chai** - Testing
- **Ethers.js** - Blockchain integration

## 📋 Features

### Core Features
- ✅ Agent registration with metadata
- ✅ Weighted rating system
- ✅ Manipulation protection (Sybil resistance)
- ✅ Complete performance history
- ✅ Real-time score calculation
- ✅ Badges and achievements for agents

### Reputation Metrics
- ⭐ Average rating (1-5 stars)
- 📊 Total reviews
- 🎯 Success rate (completed tasks)
- ⏱️ Average response time
- 💰 Total volume processed
- 🏆 Reputation level (Bronze, Silver, Gold, Platinum)

### Protections
- 🛡️ One review per client per agent
- 🔒 Identity verification (optional)
- ⚖️ Penalties for suspicious reviews
- 📊 Manipulation pattern detection

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Compile contracts
npm run compile

# Run tests
npm run test

# Deploy to Base testnet
npm run deploy:sepolia

# Deploy to Base mainnet
npm run deploy:mainnet
```

## 📊 Smart Contracts

### ReputationRegistry

Main contract managing agent reputation.

```solidity
// Register agent
function registerAgent(
    string memory name,
    string memory agentType,
    bytes memory metadata
) external

// Add review
function addRating(
    address agent,
    uint8 rating,
    bytes calldata proof
) external

// Get reputation
function getReputation(address agent) external view returns (
    uint256 avgRating,
    uint256 totalRatings,
    uint256 successfulTasks,
    uint256 reputationLevel
)
```

### ReputationBadge

Badge system based on performance.

```solidity
function awardBadge(address agent, uint8 badgeType) external
function getBadges(address agent) external view returns (uint8[] memory)
```

## 🔌 CLI Tool

Command-line tool to interact with the protocol.

```bash
# Register agent
npm run cli register --name "Claude Analyst" --type "analysis"

# Rate agent
npm run cli rate --agent 0x... --rating 5

# Query reputation
npm run cli reputation --agent 0x...

# View history
npm run cli history --agent 0x...
```

## 📊 Usage Example

```typescript
import { ReputationProtocol } from './src/protocol';

const protocol = await ReputationProtocol.deploy();

// Register agent
await protocol.registerAgent(
    "0x123...",
    "Claude Sonnet",
    "analysis",
    JSON.stringify({ capabilities: ["data", "research"] })
);

// Add review
await protocol.addRating(
    "0x123...",
    5,
    proof
);

// Query reputation
const reputation = await protocol.getReputation("0x123...");
console.log(`Rating: ${reputation.avgRating}/5`);
console.log(`Level: ${reputation.reputationLevel}`);
```

## 🎨 Reputation Badges

| Level | Score | Badge |
|-------|-------|-------|
| Bronze | 0-4.0 | 🥉 Confirmed Agent |
| Silver | 4.0-4.5 | 🥈 Trusted Agent |
| Gold | 4.5-4.8 | 🥇 Excellent Agent |
| Platinum | 4.8-5.0 | 💎 Elite Agent |

## 📊 Advanced Metrics

### Score Calculation

Score is calculated using weighted average:

```
Score = (Σ (Rating × Weight)) / Σ Weight

Where:
- Rating: client review (1-5)
- Weight: based on client trust and recency
```

### Weighting Factors

1. **Client Trust**: Clients with history are more trustworthy
2. **Recency**: Recent reviews have more weight
3. **Volume**: Clients using more services have more weight
4. **Diversity**: Reviews from different clients are more valuable

## 🔒 Security

- ✅ Reentrancy guards
- ✅ Access control (Ownable)
- ✅ Rate limiting for reviews
- ✅ Signature verification
- ✅ Manipulation protection (Sybil resistance)
- ✅ Complete event auditing

## 📈 Analytics and Insights

The protocol emits events for analytics:

```solidity
event AgentRegistered(address indexed agent, string name, uint256 timestamp);
event RatingAdded(address indexed agent, address indexed rater, uint8 rating, uint256 timestamp);
event BadgeAwarded(address indexed agent, uint8 badgeType, uint256 timestamp);
event ReputationChanged(address indexed agent, uint256 oldScore, uint256 newScore);
```

## 🔌 Integration

The protocol can be easily integrated with other projects:

```typescript
// Marketplace can use to filter by reputation
const topAgents = await protocol.getTopAgents(4.5);

// Task managers can use to select agents
const bestAgent = await protocol.findBestAgent(["analysis", "writing"]);
```

## 📝 Gaps Filled

1. **Immutability**: Reviews cannot be altered after recording
2. **Transparency**: All reviews are public and auditable
3. **Portability**: Reputation follows agents across platforms
4. **Anti-manipulation**: Robust system against fake reviews
5. **Comparison**: Facilitates comparing agents from different sources

## 🤝 Contributing

This protocol is open source and welcomes community contributions!

## 📄 License

MIT License
