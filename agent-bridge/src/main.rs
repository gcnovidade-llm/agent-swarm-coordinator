mod agent;
mod signature;
mod rate_limit;
mod contract_interface;
mod config;
mod error;
mod lib;

use agent_bridge::{AgentBridge, AgentBridgeConfig, AgentConfig};
use clap::{Parser, Subcommand};
use tracing::{info, error};
use tracing_subscriber;

#[derive(Parser)]
#[command(name = "agent-bridge")]
#[command(about = "AI Agent Bridge - Ponte segura para agentes de IA na Base", long_about = None)]
struct Cli {
    #[command(subcommand)]
    command: Commands,
}

#[derive(Subcommand)]
enum Commands {
    /// Inicia o servidor do Agent Bridge
    Start {
        /// Porta para ouvir
        #[arg(short, long, default_value = "8080")]
        port: u16,

        /// URL do RPC
        #[arg(long)]
        rpc_url: Option<String>,

        /// Endereço do contrato
        #[arg(long)]
        contract_address: Option<String>,
    },
    /// Registra um novo agente
    RegisterAgent {
        /// ID do agente
        agent_id: String,

        /// Chave pública do agente
        #[arg(long)]
        public_key: String,

        /// Roles do agente (separados por vírgula)
        #[arg(long)]
        roles: String,

        /// Rate limit (requisições por minuto)
        #[arg(long, default_value = "100")]
        rate_limit: u32,
    },
    /// Verifica status de um agente
    AgentStatus {
        /// ID do agente
        agent_id: String,
    },
    /// Atualiza rate limit de um agente
    UpdateRateLimit {
        /// ID do agente
        agent_id: String,

        /// Novo rate limit
        new_limit: u32,
    },
    /// Ban um agente
    BanAgent {
        /// ID do agente
        agent_id: String,
    },
    /// Desban um agente
    UnbanAgent {
        /// ID do agente
        agent_id: String,
    },
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let cli = Cli::parse();

    // Inicializar logging
    tracing_subscriber::fmt::init();

    match cli.command {
        Commands::Start { port, rpc_url, contract_address } => {
            start_server(port, rpc_url, contract_address).await
        }
        Commands::RegisterAgent { agent_id, public_key, roles, rate_limit } => {
            register_agent(agent_id, public_key, roles, rate_limit).await
        }
        Commands::AgentStatus { agent_id } => {
            check_agent_status(agent_id).await
        }
        Commands::UpdateRateLimit { agent_id, new_limit } => {
            update_rate_limit(agent_id, new_limit).await
        }
        Commands::BanAgent { agent_id } => {
            ban_agent(agent_id).await
        }
        Commands::UnbanAgent { agent_id } => {
            unban_agent(agent_id).await
        }
    }
}

async fn start_server(
    port: u16,
    rpc_url: Option<String>,
    contract_address: Option<String>,
) -> anyhow::Result<()> {
    info!("🚀 Iniciando Agent Bridge na porta {}", port);

    let config = if rpc_url.is_some() || contract_address.is_some() {
        AgentBridgeConfig {
            rpc_url: rpc_url.unwrap_or_else(|| "https://mainnet.base.org".to_string()),
            bridge_contract_address: contract_address
                .unwrap_or_else(|| "0x0000000000000000000000000000000000000000".to_string())
                .parse()?,
            private_key: ethers::types::H256::zero(),
            rate_limit_config: agent_bridge::rate_limit::RateLimitConfig::default(),
            chain_id: 8453,
            log_level: "info".to_string(),
        }
    } else {
        AgentBridgeConfig::from_env()?
    };

    let bridge = AgentBridge::new(config).await?;

    info!("✅ Agent Bridge iniciado com sucesso!");
    info!("📡 Escutando em http://0.0.0.0:{}", port);

    // Em produção, iniciar servidor HTTP/Axum aqui
    // Por enquanto, apenas espera indefinidamente
    tokio::signal::ctrl_c().await?;
    info!("👋 Encerrando Agent Bridge");

    Ok(())
}

async fn register_agent(
    agent_id: String,
    public_key: String,
    roles: String,
    rate_limit: u32,
) -> anyhow::Result<()> {
    let config = AgentBridgeConfig::from_env()?;
    let bridge = AgentBridge::new(config).await?;

    let agent_config = AgentConfig {
        public_key,
        roles: roles.split(',').map(|s| s.trim().to_string()).collect(),
        rate_limit,
        whitelisted_contracts: vec![],
    };

    bridge.register_agent(&agent_id, agent_config).await?;

    info!("✅ Agente {} registrado com sucesso!", agent_id);

    Ok(())
}

async fn check_agent_status(agent_id: String) -> anyhow::Result<()> {
    let config = AgentBridgeConfig::from_env()?;
    let bridge = AgentBridge::new(config).await?;

    match bridge.get_agent_info(&agent_id).await {
        Some(agent) => {
            info!("📊 Status do Agente: {}", agent_id);
            info!("   ID: {}", agent.id);
            info!("   Roles: {:?}", agent.config.roles);
            info!("   Rate Limit: {}", agent.config.rate_limit);
            info!("   Banido: {}", agent.is_banned);
            info!("   Requests: {}", agent.request_count);
        }
        None => {
            error!("❌ Agente {} não encontrado", agent_id);
        }
    }

    Ok(())
}

async fn update_rate_limit(agent_id: String, new_limit: u32) -> anyhow::Result<()> {
    let config = AgentBridgeConfig::from_env()?;
    let bridge = AgentBridge::new(config).await?;

    bridge.update_agent_rate_limit(&agent_id, new_limit).await?;

    info!("✅ Rate limit do agente {} atualizado para {}", agent_id, new_limit);

    Ok(())
}

async fn ban_agent(agent_id: String) -> anyhow::Result<()> {
    let config = AgentBridgeConfig::from_env()?;
    let bridge = AgentBridge::new(config).await?;

    bridge.ban_agent(&agent_id).await?;

    info!("✅ Agente {} banido", agent_id);

    Ok(())
}

async fn unban_agent(agent_id: String) -> anyhow::Result<()> {
    let config = AgentBridgeConfig::from_env()?;
    let bridge = AgentBridge::new(config).await?;

    bridge.unban_agent(&agent_id).await?;

    info!("✅ Agente {} desbanido", agent_id);

    Ok(())
}
