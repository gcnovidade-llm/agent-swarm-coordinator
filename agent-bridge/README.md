# AI Agent Bridge 🔌

An optimized bridge enabling AI agents to interact directly with smart contracts on the Base blockchain securely and efficiently.

## 🎯 Mission

This project addresses critical gaps:

- **Gap 1**: Existing tools are generic, not optimized for AI agents
- **Gap 2**: Lack of specific security for AI agents interacting with contracts
- **Gap 3**: Agent signature verification is complex and error-prone
- **Gap 4**: Rate limiting and access control are difficult to implement correctly

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────┐
│              AI Agent                             │
│  (Claude, GPT, Custom Agent)                      │
└──────────────────┬──────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────┐
│         AI Agent Bridge (Rust)                      │
│  ┌──────────────────────────────────────────────┐  │
│  │  Signature Verifier                            │  │
│  │  - Verifies agent signatures                 │  │
│  │  - Validates permissions                     │  │
│  │  - Detects replay attacks                    │  │
│  └──────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────┐  │
│  │  Rate Limiter                                  │  │
│  │  - Controls call frequency                   │  │
│  │  - Prevents abuse                           │  │
│  │  - Per tokens                                │  │
│  └──────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────┐  │
│  │  Contract Interface                          │  │
│  │  - Contract abstraction                      │  │
│  │  - Type-safe interactions                    │  │
│  │  - Gas optimization                          │  │
│  └──────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────┐  │
│  │  Access Control                              │  │
│  │  - RBAC for agents                           │  │
│  │  - Whitelist/Blacklist                        │  │
│  │  - Temporal restrictions                     │  │
│  └──────────────────────────────────────────────┘  │
└──────────────────┬──────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────┐
│         Smart Contracts (Solidity)                  │
│  - AgentBridge Contract                            │
│  - Role Management                                 │
│  - Rate Limiting on-chain                          │
└─────────────────────────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────┐
│              Base Blockchain                        │
│  - USDC                                             │
│  - DApps                                            │
│  - Other contracts                                   │
└─────────────────────────────────────────────────────┘
```

## 🔧 Technologies

- **Rust** - Core language (performance + security)
- **Foundry** - Solidity development framework
- **Solidity 0.8.19** - Smart contracts
- **ethers-rs** - Blockchain integration
- **serde** - Serialization/deserialization
- **tokio** - Async runtime

## 📋 Features

### Core Features
- ✅ Agent signature verification
- ✅ Rate limiting per-tenant
- ✅ Access control (RBAC)
- ✅ Whitelisting/blacklisting system
- ✅ Replay attack detection
- ✅ Gas estimation and optimization
- ✅ Transaction batching
- ✅ Metamask wallet integration

### Security
- 🔒 Cryptographic signature verification
- 🛡️ Replay attack protection
- ⏱️ Configurable rate limiting
- 🔐 Role-based access control (RBAC)
- 📊 Logging and auditing
- ⚡ On-chain rate limiting

### Performance
- ⚡ Persistent connections
- 📦 Transaction batching
- 🎯 Gas optimization
- 💾 Intelligent caching
- 🔄 Connection pooling

## 🚀 Quick Start

### Prerequisites

```bash
# Install Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# Install Foundry
curl -L https://foundry.paradigm.xyz | bash
foundryup
```

### Installation and Execution

```bash
# Clone and install
cd agent-bridge
cargo build --release

# Configure
cp .env.example .env
# Edit .env with your settings

# Deploy contracts
forge script script/Deploy.s.sol:DeployScript --rpc-url $BASE_RPC_URL --broadcast

# Start bridge
cargo run --release

# Or with specific flags
cargo run --release -- --network base --port 8080
```

## 📊 Smart Contracts

### AgentBridge

Main contract managing agent interactions.

```solidity
// Check agent permissions
function checkAgentPermissions(address agent, bytes4 selector) external view returns (bool);

// Execute call on behalf of agent
function executeCall(
    address target,
    bytes calldata data,
    uint256 value
) external payable returns (bytes memory);

// Set rate limit for agent
function setAgentRateLimit(address agent, uint256 limit) external;

// Ban/unban agent
function banAgent(address agent) external;
function unbanAgent(address agent) external;
```

### RateLimiter

On-chain rate limiting system.

```solidity
function checkRateLimit(address agent) external returns (bool);
function consumeRateLimit(address agent) external;
function getRateLimit(address agent) external view returns (uint256, uint256);
```

## 🔌 Rust API

### Usage Example

```rust
use agent_bridge::{AgentBridge, AgentConfig};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Initialize bridge
    let config = AgentConfig::from_env()?;
    let bridge = AgentBridge::new(config).await?;

    // Register agent
    let agent_id = "agent-123";
    bridge.register_agent(agent_id, vec!["read", "write"]).await?;

    // Execute call
    let result = bridge.execute_call(
        agent_id,
        "0xTargetAddress",
        hex::decode("calldata...")?,
        0
    ).await?;

    println!("Result: {:?}", result);

    Ok(())
}
```

### Signature Verification

```rust
use agent_bridge::signature::{verify_agent_signature, AgentSignature};

// Verify agent signature
let signature = AgentSignature::new(
    agent_id,
    message_hash,
    signature_bytes,
    timestamp,
    nonce,
);

let is_valid = verify_agent_signature(&signature, &agent_public_key)?;

if is_valid {
    // Signature valid, proceed
    bridge.execute_authenticated_call(agent_id, target, data).await?;
}
```

### Rate Limiting

```rust
use agent_bridge::rate_limit::{RateLimiter, RateLimitConfig};

// Configure rate limiter
let rate_limiter = RateLimiter::new(RateLimitConfig {
    requests_per_minute: 100,
    burst_size: 10,
});

// Check and consume rate limit
if rate_limiter.check_and_consume(agent_id).await? {
    // Call allowed
    bridge.execute_call(agent_id, target, data).await?;
} else {
    // Rate limit exceeded
    return Err("Rate limit exceeded".into());
}
```

## 📊 Configuration

### Environment Variables

```bash
# Network
BASE_RPC_URL=https://mainnet.base.org
CHAIN_ID=8453

# Contract
BRIDGE_CONTRACT_ADDRESS=0x...
RATE_LIMITER_ADDRESS=0x...

# Agent
AGENT_ID=my-agent-id
AGENT_PRIVATE_KEY=0x...

# Server
PORT=8080
LOG_LEVEL=info
RATE_LIMIT_PER_MINUTE=100
```

### Agent Configuration

```toml
# config/agents.toml
[agents.claude-sonnet]
id = "claude-sonnet-4-6"
public_key = "0x..."
roles = ["read", "write", "execute"]
rate_limit = 100
whitelisted_contracts = ["0x...", "0x..."]

[agents.gpt-4]
id = "gpt-4"
public_key = "0x..."
roles = ["read"]
rate_limit = 50
whitelisted_contracts = ["0x..."]
```

## 🔒 Security

### Signature Verification

The bridge uses EIP-191 signatures for agent verification:

```rust
pub fn verify_agent_signature(
    signature: &AgentSignature,
    public_key: &PublicKey
) -> Result<bool, SignatureError> {
    // 1. Verify timestamp (anti-replay)
    verify_timestamp(signature.timestamp)?;

    // 2. Verify nonce (anti-replay)
    verify_nonce(signature.agent_id, signature.nonce)?;

    // 3. Reconstruct signed message
    let message = construct_message(signature)?;

    // 4. Verify ECDSA signature
    let is_valid = signature.public_key.verify(&message, &signature.signature)?;

    Ok(is_valid)
}
```

### Replay Attack Protection

- Timestamp validation (max 5 minutes difference)
- Nonce tracking on-chain
- Unique transaction hashes
- Chain ID verification

### Rate Limiting

- On-chain rate limiting per-tenant
- Configurable limits per agent
- Burst capacity for flexibility
- Automatic cooldown after limit exceeded

## 📝 Gaps Filled

1. **Agent-Specific Security**: Implements security verifications specifically for AI agents
2. **Optimized Performance**: Rust provides superior performance for cryptographic operations
3. **Type Safety**: Strong type system prevents errors at compile time
4. **Agent Signature Verification**: Robust and verifiable agent authentication system
5. **Integrated Rate Limiting**: Granular and efficient access control

## 🧪 Testing

```bash
# Run Rust tests
cargo test

# Run Solidity tests with Foundry
forge test

# Test integration
cargo test --test integration_tests

# Fuzz testing
cargo test -- fuzz
```

## 📊 Monitoring

### Exposed Metrics

- ✅ Requests per agent
- ✅ Success rate
- ✅ Error rate
- ✅ Average latency
- ✅ Gas used
- ✅ Rate limit hits

### Logs

All events are logged with details:

```
[INFO] Agent "claude-sonnet" executed call to 0x123...
[INFO] Call completed in 245ms, gas used: 45021
[WARN] Rate limit exceeded for agent "gpt-4"
[ERROR] Signature verification failed for agent "unknown"
```

## 🤝 Contributing

This project is open source and welcomes community contributions!

## 📄 License

MIT License
