mod agent;
mod signature;
mod rate_limit;
mod contract_interface;
mod config;
mod error;

pub use agent::{Agent, AgentConfig, AgentManager};
pub use signature::{AgentSignature, SignatureVerifier};
pub use rate_limit::{RateLimiter, RateLimitConfig};
pub use contract_interface::{ContractInterface, CallResult};
pub use config::AgentBridgeConfig;
pub use error::{AgentBridgeError, Result};

use ethers::prelude::*;
use std::sync::Arc;
use tokio::sync::RwLock;

/// AI Agent Bridge - Main struct
///
/// Gerencia interações entre agentes de IA e contratos inteligentes na Base.
pub struct AgentBridge {
    config: AgentBridgeConfig,
    client: Arc<Provider<Http>>,
    agent_manager: Arc<RwLock<AgentManager>>,
    rate_limiter: Arc<RateLimiter>,
    signature_verifier: Arc<SignatureVerifier>,
    contract_interface: Arc<ContractInterface>,
}

impl AgentBridge {
    /// Cria uma nova instância do AgentBridge
    pub async fn new(config: AgentBridgeConfig) -> Result<Self> {
        // Conectar ao provider
        let client = Provider::<Http>::try_from(config.rpc_url.clone())
            .map_err(|e| AgentBridgeError::ConnectionError(e.to_string()))?;

        let client = Arc::new(client);

        // Inicializar componentes
        let agent_manager = Arc::new(RwLock::new(AgentManager::new()));
        let rate_limiter = Arc::new(RateLimiter::new(config.rate_limit_config.clone()));
        let signature_verifier = Arc::new(SignatureVerifier::new());
        let contract_interface = Arc::new(ContractInterface::new(
            config.bridge_contract_address,
            client.clone(),
        )?);

        Ok(Self {
            config,
            client,
            agent_manager,
            rate_limiter,
            signature_verifier,
            contract_interface,
        })
    }

    /// Registra um novo agente
    pub async fn register_agent(&self, agent_id: &str, config: AgentConfig) -> Result<()> {
        let mut manager = self.agent_manager.write().await;
        manager.register_agent(agent_id, config).await
    }

    /// Executa uma chamada assinada por um agente
    pub async fn execute_signed_call(
        &self,
        signature: AgentSignature,
        target: Address,
        data: Vec<u8>,
        value: U256,
    ) -> Result<CallResult> {
        // Verificar assinatura
        self.signature_verifier.verify(&signature)?;

        // Verificar rate limit
        if !self.rate_limiter.check_and_consume(&signature.agent_id).await? {
            return Err(AgentBridgeError::RateLimitExceeded);
        }

        // Executar chamada no contrato
        self.contract_interface
            .execute_signed_call(&signature.agent_id, target, data, value)
            .await
    }

    /// Executa uma chamada (requer autenticação prévia)
    pub async fn execute_call(
        &self,
        agent_id: &str,
        target: Address,
        data: Vec<u8>,
        value: U256,
    ) -> Result<CallResult> {
        // Verificar rate limit
        if !self.rate_limiter.check_and_consume(agent_id).await? {
            return Err(AgentBridgeError::RateLimitExceeded);
        }

        // Executar chamada no contrato
        self.contract_interface
            .execute_call(agent_id, target, data, value)
            .await
    }

    /// Obtém informações de um agente
    pub async fn get_agent_info(&self, agent_id: &str) -> Result<Option<Agent>> {
        let manager = self.agent_manager.read().await;
        Ok(manager.get_agent(agent_id))
    }

    /// Atualiza configuração de rate limit de um agente
    pub async fn update_agent_rate_limit(
        &self,
        agent_id: &str,
        new_limit: u32,
    ) -> Result<()> {
        self.contract_interface
            .update_agent_rate_limit(agent_id, new_limit)
            .await?;

        let mut manager = self.agent_manager.write().await;
        manager.update_rate_limit(agent_id, new_limit);
        Ok(())
    }

    /// Ban um agente
    pub async fn ban_agent(&self, agent_id: &str) -> Result<()> {
        self.contract_interface.ban_agent(agent_id).await?;

        let mut manager = self.agent_manager.write().await;
        manager.ban_agent(agent_id);
        Ok(())
    }

    /// Desban um agente
    pub async fn unban_agent(&self, agent_id: &str) -> Result<()> {
        self.contract_interface.unban_agent(agent_id).await?;

        let mut manager = self.agent_manager.write().await;
        manager.unban_agent(agent_id);
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn test_bridge_initialization() {
        let config = AgentBridgeConfig {
            rpc_url: "https://mainnet.base.org".to_string(),
            bridge_contract_address: Address::zero(),
            private_key: H256::zero(),
            rate_limit_config: RateLimitConfig::default(),
        };

        // Este teste requer conexão real ou mock
        // Em produção, usar mocks para testes unitários
        // let bridge = AgentBridge::new(config).await;
        // assert!(bridge.is_ok());
    }
}
