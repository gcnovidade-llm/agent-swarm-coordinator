use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::RwLock;
use tokio::time::{Duration, Instant};

/// Configuração de rate limiting
#[derive(Debug, Clone)]
pub struct RateLimitConfig {
    pub requests_per_minute: u32,
    pub burst_size: u32,
    pub window_seconds: u64,
}

impl Default for RateLimitConfig {
    fn default() -> Self {
        Self {
            requests_per_minute: 100,
            burst_size: 10,
            window_seconds: 60,
        }
    }
}

/// Estado de rate limit de um agente
#[derive(Debug, Clone)]
struct RateLimitState {
    count: u32,
    window_start: Instant,
    burst_tokens: u32,
    last_burst_refill: Instant,
}

/// Rate limiter por agente
pub struct RateLimiter {
    config: RateLimitConfig,
    states: Arc<RwLock<HashMap<String, RateLimitState>>>,
}

impl RateLimiter {
    pub fn new(config: RateLimitConfig) -> Self {
        Self {
            config,
            states: Arc::new(RwLock::new(HashMap::new())),
        }
    }

    /// Verifica e consome rate limit para um agente
    pub async fn check_and_consume(&self, agent_id: &str) -> crate::error::Result<bool> {
        let mut states = self.states.write().await;

        let now = Instant::now();
        let window_duration = Duration::from_secs(self.config.window_seconds);

        // Obter ou criar estado do agente
        let state = states.entry(agent_id.to_string()).or_insert_with(|| {
            RateLimitState {
                count: 0,
                window_start: now,
                burst_tokens: self.config.burst_size,
                last_burst_refill: now,
            }
        });

        // Verificar se a janela expirou
        let elapsed = now.duration_since(state.window_start);
        if elapsed >= window_duration {
            // Reset contador
            state.count = 0;
            state.window_start = now;
        }

        // Refill burst tokens
        let burst_elapsed = now.duration_since(state.last_burst_refill);
        if burst_elapsed >= Duration::from_secs(1) {
            // Refill 1 token por segundo até burst_size
            let refill_amount = burst_elapsed.as_secs() as u32;
            state.burst_tokens = (state.burst_tokens + refill_amount).min(self.config.burst_size);
            state.last_burst_refill = now;
        }

        // Verificar limites
        if state.count >= self.config.requests_per_minute {
            return Ok(false);
        }

        if state.burst_tokens == 0 {
            return Ok(false);
        }

        // Consumir tokens
        state.count += 1;
        state.burst_tokens -= 1;

        Ok(true)
    }

    /// Obtém estado atual de rate limit de um agente
    pub async fn get_state(&self, agent_id: &str) -> Option<RateLimitStatus> {
        let states = self.states.read().await;
        let state = states.get(agent_id)?;

        let now = Instant::now();
        let elapsed = now.duration_since(state.window_start).as_secs();

        Some(RateLimitStatus {
            remaining: self.config.requests_per_minute.saturating_sub(state.count),
            burst_tokens: state.burst_tokens,
            reset_in_seconds: self.config.window_seconds.saturating_sub(elapsed as u64),
        })
    }

    /// Reset estado de um agente
    pub async fn reset(&self, agent_id: &str) {
        let mut states = self.states.write().await;
        states.remove(agent_id);
    }

    /// Limpa todos os estados
    pub async fn clear_all(&self) {
        let mut states = self.states.write().await;
        states.clear();
    }
}

/// Status de rate limit
#[derive(Debug, Clone)]
pub struct RateLimitStatus {
    pub remaining: u32,
    pub burst_tokens: u32,
    pub reset_in_seconds: u64,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn test_rate_limiting() {
        let config = RateLimitConfig {
            requests_per_minute: 5,
            burst_size: 2,
            window_seconds: 60,
        };

        let rate_limiter = RateLimiter::new(config);

        // Primeiras 2 requisições devem usar burst tokens
        assert!(rate_limiter.check_and_consume("agent1").await.unwrap());
        assert!(rate_limiter.check_and_consume("agent1").await.unwrap());

        // Burst tokens esgotados, usar contador normal
        assert!(rate_limiter.check_and_consume("agent1").await.unwrap());
        assert!(rate_limiter.check_and_consume("agent1").await.unwrap());
        assert!(rate_limiter.check_and_consume("agent1").await.unwrap());

        // Limite atingido
        assert!(!rate_limiter.check_and_consume("agent1").await.unwrap());
    }

    #[tokio::test]
    async fn test_different_agents() {
        let config = RateLimitConfig {
            requests_per_minute: 1,
            burst_size: 0,
            window_seconds: 60,
        };

        let rate_limiter = RateLimiter::new(config);

        // Agentes diferentes devem ter limites independentes
        assert!(rate_limiter.check_and_consume("agent1").await.unwrap());
        assert!(!rate_limiter.check_and_consume("agent1").await.unwrap());

        assert!(rate_limiter.check_and_consume("agent2").await.unwrap());
        assert!(!rate_limiter.check_and_consume("agent2").await.unwrap());
    }
}
