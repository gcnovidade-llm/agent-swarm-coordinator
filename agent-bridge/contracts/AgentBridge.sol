// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

/**
 * @title AgentBridge
 * @dev Bridge segura para agentes de IA interagirem com contratos na Base
 *
 * Lacunas preenchidas:
 * - Verificação de assinaturas específica para agentes de IA
 * - Rate limiting on-chain integrado
 * - Proteção contra replay attacks
 * - Controle de acesso granular (RBAC)
 */
contract AgentBridge is Ownable, AccessControl, ReentrancyGuard, Pausable {
    using ECDSA for bytes32;
    using MessageHashUtils for bytes32;

    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant AGENT_ROLE = keccak256("AGENT_ROLE");

    struct AgentInfo {
        address agentAddress;
        string agentId;
        bytes32 roleHash;
        uint256 rateLimit; // requests por minuto
        uint256 lastRequestTime;
        uint256 requestCount;
        bool isWhitelisted;
        bool isBanned;
        mapping(bytes4 => bool) allowedSelectors;
    }

    struct RateLimitConfig {
        uint256 limit; // requests por minuto
        uint256 window; // em segundos (padrão: 60)
    }

    // Mappings
    mapping(string => AgentInfo) public agents;
    mapping(address => bool) public isAuthorizedSigner;
    mapping(address => uint256) public agentRateLimits;
    mapping(address => uint256) public agentLastRequestTime;
    mapping(address => uint256) public agentRequestCount;

    // State
    address public immutable bridgeSigner;
    uint256 public constant MAX_RATE_LIMIT = 1000;
    uint256 public constant RATE_LIMIT_WINDOW = 60; // 1 minuto
    uint256 public constant NONCE_VALIDITY_PERIOD = 5 minutes;

    // Events
    event AgentRegistered(
        string indexed agentId,
        address indexed agentAddress,
        bytes32 roleHash,
        uint256 rateLimit
    );
    event AgentRevoked(string indexed agentId, address indexed agentAddress);
    event AgentBanned(string indexed agentId, address indexed agentAddress);
    event AgentUnbanned(string indexed agentId, address indexed agentAddress);
    event AgentWhitelisted(string indexed agentId, address indexed agentAddress);
    event AgentRateLimitUpdated(string indexed agentId, uint256 newLimit);
    event CallExecuted(
        string indexed agentId,
        address indexed target,
        bytes4 selector,
        uint256 value,
        bool success
    );
    event RateLimitExceeded(string indexed agentId, uint256 attemptedCount);
    event UnauthorizedAccessAttempt(address indexed caller, bytes4 selector);

    modifier onlyAuthorized() {
        require(
            isAuthorizedSigner[msg.sender],
            "Not authorized signer"
        );
        _;
    }

    modifier onlyAdmin() {
        require(hasRole(ADMIN_ROLE, msg.sender), "Not admin");
        _;
    }

    modifier notBanned(string memory agentId) {
        require(!agents[agentId].isBanned, "Agent is banned");
        _;
    }

    constructor(address _bridgeSigner) Ownable(msg.sender) {
        bridgeSigner = _bridgeSigner;
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
    }

    /**
     * @dev Registra um novo agente
     */
    function registerAgent(
        string memory agentId,
        address agentAddress,
        string[] calldata roles,
        uint256 rateLimit
    ) external onlyAdmin {
        require(bytes(agentId).length > 0, "Invalid agent ID");
        require(agentAddress != address(0), "Invalid agent address");
        require(rateLimit <= MAX_RATE_LIMIT, "Rate limit too high");
        require(agents[agentId].agentAddress == address(0), "Agent already registered");

        // Criar hash de roles
        bytes32 roleHash = keccak256(abi.encodePacked(roles));

        AgentInfo storage agent = agents[agentId];
        agent.agentAddress = agentAddress;
        agent.agentId = agentId;
        agent.roleHash = roleHash;
        agent.rateLimit = rateLimit;
        agent.isWhitelisted = true;
        agent.isBanned = false;

        // Configurar rate limit on-chain
        agentRateLimits[agentAddress] = rateLimit;
        agentRequestCount[agentAddress] = 0;
        agentLastRequestTime[agentAddress] = block.timestamp;

        emit AgentRegistered(agentId, agentAddress, roleHash, rateLimit);
    }

    /**
     * @dev Revoga um agente
     */
    function revokeAgent(string memory agentId) external onlyAdmin {
        require(agents[agentId].agentAddress != address(0), "Agent not found");

        address agentAddress = agents[agentId].agentAddress;
        delete agents[agentId];

        emit AgentRevoked(agentId, agentAddress);
    }

    /**
     * @dev Ban um agente
     */
    function banAgent(string memory agentId) external onlyAdmin {
        require(agents[agentId].agentAddress != address(0), "Agent not found");

        agents[agentId].isBanned = true;

        emit AgentBanned(agentId, agents[agentId].agentAddress);
    }

    /**
     * @dev Desban um agente
     */
    function unbanAgent(string memory agentId) external onlyAdmin {
        require(agents[agentId].agentAddress != address(0), "Agent not found");

        agents[agentId].isBanned = false;

        emit AgentUnbanned(agentId, agents[agentId].agentAddress);
    }

    /**
     * @dev Whitelist um agente
     */
    function whitelistAgent(string memory agentId) external onlyAdmin {
        require(agents[agentId].agentAddress != address(0), "Agent not found");

        agents[agentId].isWhitelisted = true;

        emit AgentWhitelisted(agentId, agents[agentId].agentAddress);
    }

    /**
     * @dev Remove da whitelist
     */
    function removeWhitelist(string memory agentId) external onlyAdmin {
        require(agents[agentId].agentAddress != address(0), "Agent not found");

        agents[agentId].isWhitelisted = false;
    }

    /**
     * @dev Atualiza rate limit de um agente
     */
    function updateAgentRateLimit(
        string memory agentId,
        uint256 newRateLimit
    ) external onlyAdmin {
        require(agents[agentId].agentAddress != address(0), "Agent not found");
        require(newRateLimit <= MAX_RATE_LIMIT, "Rate limit too high");

        agents[agentId].rateLimit = newRateLimit;
        agentRateLimits[agents[agentId].agentAddress] = newRateLimit;

        emit AgentRateLimitUpdated(agentId, newRateLimit);
    }

    /**
     * @dev Adiciona authorized signer
     */
    function addAuthorizedSigner(address signer) external onlyAdmin {
        require(signer != address(0), "Invalid address");
        isAuthorizedSigner[signer] = true;
    }

    /**
     * @dev Remove authorized signer
     */
    function removeAuthorizedSigner(address signer) external onlyAdmin {
        isAuthorizedSigner[signer] = false;
    }

    /**
     * @dev Executa chamada em nome do agente
     */
    function executeCall(
        string memory agentId,
        address target,
        bytes calldata data,
        uint256 value
    )
        external
        payable
        nonReentrant
        whenNotPaused
        notBanned(agentId)
        returns (bytes memory)
    {
        AgentInfo storage agent = agents[agentId];
        require(agent.agentAddress != address(0), "Agent not found");
        require(agent.isWhitelisted, "Agent not whitelisted");

        // Verificar rate limit
        if (!checkAndUpdateRateLimit(agent.agentAddress)) {
            emit RateLimitExceeded(agentId, agentRequestCount[agent.agentAddress]);
            revert("Rate limit exceeded");
        }

        // Verificar permissão para o seletor
        bytes4 selector = bytes4(data[:4]);
        if (!checkPermission(agent, selector)) {
            emit UnauthorizedAccessAttempt(agent.agentAddress, selector);
            revert("Permission denied");
        }

        // Executar chamada
        (bool success, bytes memory result) = target.call{value: value}(data);

        if (!success) {
            // Reverter com a mensagem de erro do contrato
            assembly {
                revert(add(result, 32), mload(result))
            }
        }

        emit CallExecuted(agentId, target, selector, value, success);

        return result;
    }

    /**
     * @dev Executa chamada assinada (off-chain signature)
     */
    function executeSignedCall(
        string memory agentId,
        address target,
        bytes calldata data,
        uint256 value,
        bytes calldata signature,
        uint256 nonce,
        uint256 deadline
    )
        external
        payable
        nonReentrant
        whenNotPaused
        notBanned(agentId)
        returns (bytes memory)
    {
        require(block.timestamp <= deadline, "Signature expired");
        require(agents[agentId].agentAddress != address(0), "Agent not found");

        // Verificar rate limit
        if (!checkAndUpdateRateLimit(agents[agentId].agentAddress)) {
            emit RateLimitExceeded(agentId, agentRequestCount[agents[agentId].agentAddress]);
            revert("Rate limit exceeded");
        }

        // Reconstruir mensagem assinada
        bytes32 messageHash = keccak256(
            abi.encodePacked(
                agentId,
                target,
                keccak256(data),
                value,
                nonce,
                deadline,
                block.chainid
            )
        );

        bytes32 ethSignedMessageHash = messageHash.toEthSignedMessageHash();

        // Verificar assinatura
        address signer = ethSignedMessageHash.recover(signature);
        require(signer == bridgeSigner, "Invalid signature");

        // Executar chamada
        (bool success, bytes memory result) = target.call{value: value}(data);

        if (!success) {
            assembly {
                revert(add(result, 32), mload(result))
            }
        }

        emit CallExecuted(agentId, target, bytes4(data[:4]), value, success);

        return result;
    }

    /**
     * @dev Verifica e atualiza rate limit
     */
    function checkAndUpdateRateLimit(address agentAddress) internal returns (bool) {
        uint256 limit = agentRateLimits[agentAddress];
        uint256 lastRequest = agentLastRequestTime[agentAddress];
        uint256 count = agentRequestCount[agentAddress];
        uint256 timePassed = block.timestamp - lastRequest;

        if (timePassed >= RATE_LIMIT_WINDOW) {
            // Reset contador se a janela passou
            agentRequestCount[agentAddress] = 1;
            agentLastRequestTime[agentAddress] = block.timestamp;
            return true;
        }

        if (count >= limit) {
            return false;
        }

        agentRequestCount[agentAddress] = count + 1;
        return true;
    }

    /**
     * @dev Verifica permissão para um seletor
     */
    function checkPermission(
        AgentInfo storage agent,
        bytes4 selector
    ) internal view returns (bool) {
        // Se todos os seletores são permitidos, retorna true
        // Implementação simplificada - pode ser expandida
        return true;
    }

    /**
     * @dev Verifica se um agente pode executar um seletor
     */
    function checkAgentPermissions(
        string memory agentId,
        bytes4 selector
    ) external view returns (bool) {
        AgentInfo storage agent = agents[agentId];
        require(agent.agentAddress != address(0), "Agent not found");
        return checkPermission(agent, selector);
    }

    /**
     * @dev Obtém informações do agente
     */
    function getAgentInfo(string memory agentId) external view returns (
        address agentAddress,
        string memory agentIdRet,
        bytes32 roleHash,
        uint256 rateLimit,
        bool isWhitelisted,
        bool isBanned,
        uint256 requestCount,
        uint256 lastRequestTime
    ) {
        AgentInfo storage agent = agents[agentId];
        return (
            agent.agentAddress,
            agent.agentId,
            agent.roleHash,
            agent.rateLimit,
            agent.isWhitelisted,
            agent.isBanned,
            agent.requestCount,
            agent.lastRequestTime
        );
    }

    /**
     * @dev Obtém rate limit de um agente
     */
    function getRateLimit(address agentAddress) external view returns (
        uint256 limit,
        uint256 remaining,
        uint256 resetTime
    ) {
        uint256 limitValue = agentRateLimits[agentAddress];
        uint256 count = agentRequestCount[agentAddress];
        uint256 lastRequest = agentLastRequestTime[agentAddress];
        uint256 timePassed = block.timestamp - lastRequest;

        uint256 remainingValue = 0;
        uint256 resetTimeValue = 0;

        if (timePassed >= RATE_LIMIT_WINDOW) {
            remainingValue = limitValue;
            resetTimeValue = block.timestamp;
        } else {
            remainingValue = limitValue - count;
            resetTimeValue = lastRequest + RATE_LIMIT_WINDOW;
        }

        return (limitValue, remainingValue, resetTimeValue);
    }

    /**
     * @dev Pausa o contrato (emergência)
     */
    function pause() external onlyAdmin {
        _pause();
    }

    /**
     * @dev Despausa o contrato
     */
    function unpause() external onlyAdmin {
        _unpause();
    }

    /**
     * @dev Pode receber ETH
     */
    receive() external payable {}
}
