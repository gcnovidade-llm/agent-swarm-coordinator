use ethers::types::{Address, H256};
use serde::Deserialize;
use std::env;

/// Configuração principal do AgentBridge
#[derive(Debug, Clone)]
pub struct AgentBridgeConfig {
    pub rpc_url: String,
    pub bridge_contract_address: Address,
    pub private_key: H256,
    pub rate_limit_config: super::rate_limit::RateLimitConfig,
    pub chain_id: u64,
    pub log_level: String,
}

impl AgentBridgeConfig {
    /// Carrega configuração do ambiente
    pub fn from_env() -> Result<Self, Box<dyn std::error::Error>> {
        Ok(Self {
            rpc_url: env::var("BASE_RPC_URL")
                .unwrap_or_else(|_| "https://mainnet.base.org".to_string()),
            bridge_contract_address: env::var("BRIDGE_CONTRACT_ADDRESS")
                .unwrap_or_else(|_| "0x0000000000000000000000000000000000000000".to_string())
                .parse()?,
            private_key: env::var("PRIVATE_KEY")
                .unwrap_or_else(|_| "0x0000000000000000000000000000000000000000000000000000000000000000".to_string())
                .parse()?,
            rate_limit_config: super::rate_limit::RateLimitConfig {
                requests_per_minute: env::var("RATE_LIMIT_PER_MINUTE")
                    .unwrap_or_else(|_| "100".to_string())
                    .parse()
                    .unwrap_or(100),
                burst_size: env::var("BURST_SIZE")
                    .unwrap_or_else(|_| "10".to_string())
                    .parse()
                    .unwrap_or(10),
                window_seconds: 60,
            },
            chain_id: env::var("CHAIN_ID")
                .unwrap_or_else(|_| "8453".to_string()) // Base
                .parse()
                .unwrap_or(8453),
            log_level: env::var("LOG_LEVEL").unwrap_or_else(|_| "info".to_string()),
        })
    }

    /// Carrega configuração de um arquivo TOML
    pub fn from_file(path: &str) -> Result<Self, Box<dyn std::error::Error>> {
        let content = std::fs::read_to_string(path)?;
        let config: ConfigFile = toml::from_str(&content)?;
        Ok(config.into())
    }
}

/// Estrutura do arquivo de configuração TOML
#[derive(Debug, Deserialize)]
struct ConfigFile {
    network: NetworkConfig,
    agent_bridge: AgentBridgeFileConfig,
}

#[derive(Debug, Deserialize)]
struct NetworkConfig {
    rpc_url: String,
    chain_id: u64,
}

#[derive(Debug, Deserialize)]
struct AgentBridgeFileConfig {
    contract_address: String,
    private_key: String,
    rate_limit: RateLimitFileConfig,
    log_level: Option<String>,
}

#[derive(Debug, Deserialize)]
struct RateLimitFileConfig {
    requests_per_minute: Option<u32>,
    burst_size: Option<u32>,
}

impl From<ConfigFile> for AgentBridgeConfig {
    fn from(file: ConfigFile) -> Self {
        Self {
            rpc_url: file.network.rpc_url,
            bridge_contract_address: file
                .agent_bridge
                .contract_address
                .parse()
                .unwrap_or(Address::zero()),
            private_key: file
                .agent_bridge
                .private_key
                .parse()
                .unwrap_or(H256::zero()),
            rate_limit_config: super::rate_limit::RateLimitConfig {
                requests_per_minute: file
                    .agent_bridge
                    .rate_limit
                    .requests_per_minute
                    .unwrap_or(100),
                burst_size: file
                    .agent_bridge
                    .rate_limit
                    .burst_size
                    .unwrap_or(10),
                window_seconds: 60,
            },
            chain_id: file.network.chain_id,
            log_level: file
                .agent_bridge
                .log_level
                .unwrap_or_else(|| "info".to_string()),
        }
    }
}
