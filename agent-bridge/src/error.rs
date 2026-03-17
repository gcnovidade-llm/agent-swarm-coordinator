/// Tipo de resultado para operações do AgentBridge
pub type Result<T> = std::result::Result<T, AgentBridgeError>;

/// Erros do AgentBridge
#[derive(Debug, thiserror::Error)]
pub enum AgentBridgeError {
    #[error("Connection error: {0}")]
    ConnectionError(String),

    #[error("Signature verification failed: {0}")]
    SignatureVerificationFailed(String),

    #[error("Invalid timestamp: {0}")]
    InvalidTimestamp(String),

    #[error("Invalid nonce")]
    InvalidNonce,

    #[error("Rate limit exceeded")]
    RateLimitExceeded,

    #[error("Agent already registered: {0}")]
    AgentAlreadyRegistered(String),

    #[error("Agent not found: {0}")]
    AgentNotFound(String),

    #[error("Agent is banned: {0}")]
    AgentBanned(String),

    #[error("Permission denied for selector: {0:?}")]
    PermissionDenied([u8; 4]),

    #[error("Contract call failed: {0}")]
    ContractCallFailed(String),

    #[error("Transaction failed: {0}")]
    TransactionFailed(String),

    #[error("Invalid configuration: {0}")]
    InvalidConfig(String),

    #[error("IO error: {0}")]
    IoError(#[from] std::io::Error),

    #[error("Serialization error: {0}")]
    SerializationError(String),

    #[error("Deserialization error: {0}")]
    DeserializationError(String),

    #[error("Unknown error: {0}")]
    Unknown(String),
}

impl From<ethers::providers::ProviderError> for AgentBridgeError {
    fn from(err: ethers::providers::ProviderError) -> Self {
        AgentBridgeError::ConnectionError(err.to_string())
    }
}

impl From<serde_json::Error> for AgentBridgeError {
    fn from(err: serde_json::Error) -> Self {
        AgentBridgeError::DeserializationError(err.to_string())
    }
}
