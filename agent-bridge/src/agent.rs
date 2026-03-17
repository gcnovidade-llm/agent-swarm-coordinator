use ethers::types::H256;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// Configuração de um agente
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AgentConfig {
    pub public_key: String,
    pub roles: Vec<String>,
    pub rate_limit: u32,
    pub whitelisted_contracts: Vec<String>,
}

impl Default for AgentConfig {
    fn default() -> Self {
        Self {
            public_key: String::new(),
            roles: vec!["read".to_string()],
            rate_limit: 100,
            whitelisted_contracts: vec![],
        }
    }
}

/// Informações de um agente registrado
#[derive(Debug, Clone)]
pub struct Agent {
    pub id: String,
    pub config: AgentConfig,
    pub is_banned: bool,
    pub request_count: u64,
    pub last_request: u64,
}

/// Gerenciador de agentes
pub struct AgentManager {
    agents: HashMap<String, Agent>,
}

impl AgentManager {
    pub fn new() -> Self {
        Self {
            agents: HashMap::new(),
        }
    }

    /// Registra um novo agente
    pub async fn register_agent(&mut self, agent_id: &str, config: AgentConfig) -> Result<()> {
        if self.agents.contains_key(agent_id) {
            return Err(crate::error::AgentBridgeError::AgentAlreadyRegistered(
                agent_id.to_string(),
            ));
        }

        let agent = Agent {
            id: agent_id.to_string(),
            config,
            is_banned: false,
            request_count: 0,
            last_request: 0,
        };

        self.agents.insert(agent_id.to_string(), agent);
        Ok(())
    }

    /// Obtém um agente por ID
    pub fn get_agent(&self, agent_id: &str) -> Option<Agent> {
        self.agents.get(agent_id).cloned()
    }

    /// Verifica se um agente existe
    pub fn agent_exists(&self, agent_id: &str) -> bool {
        self.agents.contains_key(agent_id)
    }

    /// Atualiza rate limit de um agente
    pub fn update_rate_limit(&mut self, agent_id: &str, new_limit: u32) {
        if let Some(agent) = self.agents.get_mut(agent_id) {
            agent.config.rate_limit = new_limit;
        }
    }

    /// Ban um agente
    pub fn ban_agent(&mut self, agent_id: &str) {
        if let Some(agent) = self.agents.get_mut(agent_id) {
            agent.is_banned = true;
        }
    }

    /// Desban um agente
    pub fn unban_agent(&mut self, agent_id: &str) {
        if let Some(agent) = self.agents.get_mut(agent_id) {
            agent.is_banned = false;
        }
    }

    /// Verifica se agente está banido
    pub fn is_agent_banned(&self, agent_id: &str) -> bool {
        self.agents
            .get(agent_id)
            .map(|a| a.is_banned)
            .unwrap_or(false)
    }

    /// Incrementa contador de requisições de um agente
    pub fn increment_request_count(&mut self, agent_id: &str) {
        if let Some(agent) = self.agents.get_mut(agent_id) {
            agent.request_count += 1;
            agent.last_request = std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_secs();
        }
    }

    /// Obtém todos os agentes
    pub fn get_all_agents(&self) -> Vec<Agent> {
        self.agents.values().cloned().collect()
    }

    /// Remove um agente
    pub fn remove_agent(&mut self, agent_id: &str) {
        self.agents.remove(agent_id);
    }
}

use crate::error::Result;
