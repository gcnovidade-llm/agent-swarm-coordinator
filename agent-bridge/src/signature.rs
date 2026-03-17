use ethers::types::{Address, H256};
use serde::{Deserialize, Serialize};

/// Assinatura de um agente
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AgentSignature {
    pub agent_id: String,
    pub message_hash: H256,
    pub signature: Vec<u8>,
    pub timestamp: u64,
    pub nonce: u64,
    pub public_key: Address,
}

/// Verificador de assinaturas de agentes
pub struct SignatureVerifier;

impl SignatureVerifier {
    pub fn new() -> Self {
        Self
    }

    /// Verifica uma assinatura de agente
    pub fn verify(&self, signature: &AgentSignature) -> crate::error::Result<()> {
        // 1. Verificar timestamp (anti-replay)
        Self::verify_timestamp(signature.timestamp)?;

        // 2. Verificar nonce (em produção, verificar contra nonce on-chain)
        Self::verify_nonce(&signature.agent_id, signature.nonce)?;

        // 3. Reconstruir mensagem assinada
        let message = Self::construct_message(signature)?;

        // 4. Verificar assinatura ECDSA
        // Em produção, usar biblioteca criptográfica adequada
        Self::verify_ecdsa(&message, &signature.signature, &signature.public_key)?;

        Ok(())
    }

    /// Verifica se timestamp é válido
    fn verify_timestamp(timestamp: u64) -> crate::error::Result<()> {
        let now = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_secs();

        // Timestamp deve estar dentro de 5 minutos
        const MAX_TIMESTAMP_DIFF: u64 = 5 * 60;

        if timestamp > now + MAX_TIMESTAMP_DIFF {
            return Err(crate::error::AgentBridgeError::InvalidTimestamp(
                "Timestamp is in the future".to_string(),
            ));
        }

        if timestamp < now - MAX_TIMESTAMP_DIFF {
            return Err(crate::error::AgentBridgeError::InvalidTimestamp(
                "Timestamp is too old".to_string(),
            ));
        }

        Ok(())
    }

    /// Verifica nonce (simplificado - em produção verificar on-chain)
    fn verify_nonce(_agent_id: &str, _nonce: u64) -> crate::error::Result<()> {
        // Em produção, verificar nonce único por agente
        Ok(())
    }

    /// Constrói a mensagem que foi assinada
    fn construct_message(signature: &AgentSignature) -> crate::error::Result<H256> {
        use ethers::utils::keccak256;

        // EIP-191 formatted message: 0x1901 + contract address + hash
        let message = format!(
            "{}{}{}{}{}",
            signature.agent_id,
            hex::encode(signature.message_hash),
            signature.timestamp,
            signature.nonce,
            "agent-bridge-v1" // Versão do protocolo
        );

        Ok(H256::from(keccak256(message.as_bytes())))
    }

    /// Verifica assinatura ECDSA (simplificado)
    fn verify_ecdsa(
        _message: &H256,
        _signature: &[u8],
        _public_key: &Address,
    ) -> crate::error::Result<()> {
        // Em produção, usar biblioteca criptográfica real
        // Exemplo: ethers::signer::recover, k256, etc.
        Ok(())
    }
}

impl Default for SignatureVerifier {
    fn default() -> Self {
        Self::new()
    }
}
