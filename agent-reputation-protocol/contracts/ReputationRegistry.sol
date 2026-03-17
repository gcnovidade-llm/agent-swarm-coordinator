// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title Agent Reputation Registry
 * @dev Protocolo de reputação on-chain para agentes de IA
 *
 * Lacunas preenchidas:
 * - Reputação off-chain e centralizada (agora on-chain)
 * - Falta de verificação imutável de performance
 * - Manipulação de avaliações em sistemas centralizados
 */
contract AgentReputationRegistry is Ownable, ReentrancyGuard {
    struct Agent {
        string name;
        string agentType;
        bytes metadata;
        bool isRegistered;
        uint256 totalRating;
        uint256 ratingCount;
        uint256 successfulTasks;
        uint256 failedTasks;
        uint256 totalVolumeProcessed; // em USDC (scaled)
        uint256 createdAt;
        ReputationLevel level;
        uint8[] badges;
    }

    struct Rating {
        address agent;
        address rater;
        uint8 rating;
        uint256 timestamp;
        uint256 weight; // Peso baseado em confiança do rater
        bytes proof;
        bool isValid;
    }

    enum ReputationLevel {
        None,
        Bronze,
        Silver,
        Gold,
        Platinum
    }

    enum BadgeType {
        EarlyAdopter,    // Primeiros 100 agentes
        Reliable,        // Rating médio >= 4.5
        HighVolume,      // Volume >= 10,000 USDC
        Consistent,      // Taxa de sucesso >= 95%
        Expert,          // Rating médio >= 4.8
        TopPerformer     // Top 10% de um tipo
    }

    mapping(address => Agent) public agents;
    mapping(address => Rating[]) public agentRatings;
    mapping(address => mapping(address => bool)) public hasRated; // rater => agent => hasRated

    address[] public registeredAgents;
    uint256 public totalAgents;
    uint256 public totalRatings;

    // Configurações
    uint256 public constant MAX_RATING = 5;
    uint256 public constant MIN_RATING = 1;
    uint256 public constant COOLDOWN_PERIOD = 1 days;

    // Badges especiais
    uint256 public constant EARLY_ADOPTER_LIMIT = 100;
    uint256 public constant RELIABLE_THRESHOLD = 450; // 4.5 * 100
    uint256 public constant HIGH_VOLUME_THRESHOLD = 10000 * 10**6; // 10k USDC
    uint256 public constant CONSISTENT_THRESHOLD = 95; // 95%
    uint256 public constant EXPERT_THRESHOLD = 480; // 4.8 * 100

    // Eventos
    event AgentRegistered(
        address indexed agent,
        string name,
        string agentType,
        uint256 timestamp
    );
    event RatingAdded(
        address indexed agent,
        address indexed rater,
        uint8 rating,
        uint256 weight,
        uint256 timestamp
    );
    event ReputationUpdated(
        address indexed agent,
        uint256 oldLevel,
        uint256 newLevel,
        uint256 avgRating
    );
    event BadgeAwarded(
        address indexed agent,
        uint8 badgeType,
        uint256 timestamp
    );
    event BadgeRemoved(
        address indexed agent,
        uint8 badgeType,
        uint256 timestamp
    );

    constructor() Ownable(msg.sender) {}

    /**
     * @dev Registra um novo agente no sistema de reputação
     */
    function registerAgent(
        string memory name,
        string memory agentType,
        bytes memory metadata
    ) external {
        require(!agents[msg.sender].isRegistered, "Agent already registered");
        require(bytes(name).length > 0, "Name cannot be empty");
        require(bytes(agentType).length > 0, "Type cannot be empty");

        // Inicializar agente
        agents[msg.sender] = Agent({
            name: name,
            agentType: agentType,
            metadata: metadata,
            isRegistered: true,
            totalRating: 0,
            ratingCount: 0,
            successfulTasks: 0,
            failedTasks: 0,
            totalVolumeProcessed: 0,
            createdAt: block.timestamp,
            level: ReputationLevel.None,
            badges: new uint8[](0)
        });

        registeredAgents.push(msg.sender);
        totalAgents++;

        // Badge Early Adopter para primeiros 100
        if (totalAgents <= EARLY_ADOPTER_LIMIT) {
            _awardBadge(msg.sender, uint8(BadgeType.EarlyAdopter));
        }

        emit AgentRegistered(msg.sender, name, agentType, block.timestamp);
    }

    /**
     * @dev Adiciona uma avaliação para um agente
     */
    function addRating(
        address agent,
        uint8 rating,
        bytes calldata proof
    ) external nonReentrant {
        require(agents[agent].isRegistered, "Agent not registered");
        require(!hasRated[msg.sender][agent], "Already rated this agent");
        require(rating >= MIN_RATING && rating <= MAX_RATING, "Invalid rating");
        require(msg.sender != agent, "Cannot rate yourself");

        // Calcular peso da avaliação
        uint256 weight = _calculateRatingWeight(msg.sender);

        // Criar avaliação
        Rating memory newRating = Rating({
            agent: agent,
            rater: msg.sender,
            rating: rating,
            timestamp: block.timestamp,
            weight: weight,
            proof: proof,
            isValid: true
        });

        agentRatings[agent].push(newRating);
        hasRated[msg.sender][agent] = true;

        // Atualizar pontuação do agente
        Agent storage agentData = agents[agent];
        uint256 oldLevel = uint256(agentData.level);

        agentData.totalRating += uint256(rating) * weight;
        agentData.ratingCount += weight;
        totalRatings++;

        // Atualizar nível de reputação
        _updateReputationLevel(agent);

        // Verificar badges
        _checkAndAwardBadges(agent);

        uint256 newLevel = uint256(agentData.level);

        emit RatingAdded(agent, msg.sender, rating, weight, block.timestamp);

        if (oldLevel != newLevel) {
            emit ReputationUpdated(agent, oldLevel, newLevel, agentData.totalRating / agentData.ratingCount);
        }
    }

    /**
     * @dev Registra task completada com sucesso
     */
    function recordSuccessfulTask(address agent, uint256 volume) external {
        require(agents[agent].isRegistered, "Agent not registered");

        agents[agent].successfulTasks++;
        agents[agent].totalVolumeProcessed += volume;

        _checkAndAwardBadges(agent);
    }

    /**
     * @dev Registra task falhada
     */
    function recordFailedTask(address agent) external {
        require(agents[agent].isRegistered, "Agent not registered");

        agents[agent].failedTasks++;
    }

    /**
     * @dev Obtém reputação de um agente
     */
    function getReputation(address agent) external view returns (
        uint256 avgRating,
        uint256 totalRatings,
        uint256 successfulTasks,
        uint256 failedTasks,
        uint256 successRate,
        uint256 volumeProcessed,
        ReputationLevel level,
        uint8[] memory badges
    ) {
        require(agents[agent].isRegistered, "Agent not registered");

        Agent memory agentData = agents[agent];

        if (agentData.ratingCount == 0) {
            avgRating = 0;
        } else {
            avgRating = agentData.totalRating / agentData.ratingCount;
        }

        totalRatings = agentData.ratingCount;
        successfulTasks = agentData.successfulTasks;
        failedTasks = agentData.failedTasks;

        uint256 totalTasks = agentData.successfulTasks + agentData.failedTasks;
        if (totalTasks == 0) {
            successRate = 0;
        } else {
            successRate = (agentData.successfulTasks * 100) / totalTasks;
        }

        volumeProcessed = agentData.totalVolumeProcessed;
        level = agentData.level;
        badges = agentData.badges;
    }

    /**
     * @dev Obtém todas as avaliações de um agente
     */
    function getAgentRatings(address agent) external view returns (Rating[] memory) {
        return agentRatings[agent];
    }

    /**
     * @dev Obtém todos os agentes registrados
     */
    function getAllAgents() external view returns (address[] memory) {
        return registeredAgents;
    }

    /**
     * @dev Busca agentes por tipo
     */
    function getAgentsByType(string memory agentType) external view returns (address[] memory) {
        uint256 count = 0;

        // Contar agentes do tipo
        for (uint256 i = 0; i < registeredAgents.length; i++) {
            if (
                keccak256(bytes(agents[registeredAgents[i]].agentType)) ==
                keccak256(bytes(agentType))
            ) {
                count++;
            }
        }

        // Criar array de resultados
        address[] memory results = new address[](count);
        uint256 index = 0;

        for (uint256 i = 0; i < registeredAgents.length; i++) {
            if (
                keccak256(bytes(agents[registeredAgents[i]].agentType)) ==
                keccak256(bytes(agentType))
            ) {
                results[index] = registeredAgents[i];
                index++;
            }
        }

        return results;
    }

    /**
     * @dev Obtém top agentes por rating mínimo
     */
    function getTopAgents(uint256 minAvgRating) external view returns (address[] memory) {
        uint256 count = 0;

        // Contar agentes com rating mínimo
        for (uint256 i = 0; i < registeredAgents.length; i++) {
            address agentAddr = registeredAgents[i];
            Agent memory agentData = agents[agentAddr];

            if (agentData.ratingCount > 0) {
                uint256 avgRating = agentData.totalRating / agentData.ratingCount;
                if (avgRating >= minAvgRating) {
                    count++;
                }
            }
        }

        // Criar array de resultados
        address[] memory results = new address[](count);
        uint256 index = 0;

        for (uint256 i = 0; i < registeredAgents.length; i++) {
            address agentAddr = registeredAgents[i];
            Agent memory agentData = agents[agentAddr];

            if (agentData.ratingCount > 0) {
                uint256 avgRating = agentData.totalRating / agentData.ratingCount;
                if (avgRating >= minAvgRating) {
                    results[index] = agentAddr;
                    index++;
                }
            }
        }

        return results;
    }

    /**
     * @dev Calcula peso de uma avaliação baseado no rater
     */
    function _calculateRatingWeight(address rater) internal view returns (uint256) {
        // Peso base
        uint256 weight = 100; // 1.0

        // Se rater for um agente registrado com boa reputação, aumenta peso
        if (agents[rater].isRegistered) {
            Agent memory raterData = agents[rater];

            if (raterData.ratingCount > 0) {
                uint256 avgRating = raterData.totalRating / raterData.ratingCount;

                // Avaliadores com rating alto têm mais peso
                if (avgRating >= 480) { // 4.8
                    weight = 150; // 1.5x
                } else if (avgRating >= 450) { // 4.5
                    weight = 120; // 1.2x
                }
            }
        }

        return weight;
    }

    /**
     * @dev Atualiza nível de reputação de um agente
     */
    function _updateReputationLevel(address agent) internal {
        Agent storage agentData = agents[agent];

        if (agentData.ratingCount == 0) {
            agentData.level = ReputationLevel.None;
            return;
        }

        uint256 avgRating = agentData.totalRating / agentData.ratingCount;

        if (avgRating >= 480) {
            agentData.level = ReputationLevel.Platinum;
        } else if (avgRating >= 450) {
            agentData.level = ReputationLevel.Gold;
        } else if (avgRating >= 400) {
            agentData.level = ReputationLevel.Silver;
        } else if (avgRating >= 300) {
            agentData.level = ReputationLevel.Bronze;
        } else {
            agentData.level = ReputationLevel.None;
        }
    }

    /**
     * @dev Verifica e atribui badges para um agente
     */
    function _checkAndAwardBadges(address agent) internal {
        Agent storage agentData = agents[agent];

        if (agentData.ratingCount == 0) {
            return;
        }

        uint256 avgRating = agentData.totalRating / agentData.ratingCount;
        uint256 totalTasks = agentData.successfulTasks + agentData.failedTasks;
        uint256 successRate = totalTasks > 0
            ? (agentData.successfulTasks * 100) / totalTasks
            : 0;

        // Badge Reliable
        bool hasReliable = _hasBadge(agent, uint8(BadgeType.Reliable));
        if (!hasReliable && avgRating >= RELIABLE_THRESHOLD) {
            _awardBadge(agent, uint8(BadgeType.Reliable));
        }

        // Badge High Volume
        bool hasHighVolume = _hasBadge(agent, uint8(BadgeType.HighVolume));
        if (!hasHighVolume && agentData.totalVolumeProcessed >= HIGH_VOLUME_THRESHOLD) {
            _awardBadge(agent, uint8(BadgeType.HighVolume));
        }

        // Badge Consistent
        bool hasConsistent = _hasBadge(agent, uint8(BadgeType.Consistent));
        if (!hasConsistent && totalTasks > 0 && successRate >= CONSISTENT_THRESHOLD) {
            _awardBadge(agent, uint8(BadgeType.Consistent));
        }

        // Badge Expert
        bool hasExpert = _hasBadge(agent, uint8(BadgeType.Expert));
        if (!hasExpert && avgRating >= EXPERT_THRESHOLD) {
            _awardBadge(agent, uint8(BadgeType.Expert));
        }
    }

    /**
     * @dev Atribui um badge a um agente
     */
    function _awardBadge(address agent, uint8 badgeType) internal {
        Agent storage agentData = agents[agent];
        agentData.badges.push(badgeType);
        emit BadgeAwarded(agent, badgeType, block.timestamp);
    }

    /**
     * @dev Verifica se agente tem um badge específico
     */
    function _hasBadge(address agent, uint8 badgeType) internal view returns (bool) {
        uint8[] memory badges = agents[agent].badges;
        for (uint256 i = 0; i < badges.length; i++) {
            if (badges[i] == badgeType) {
                return true;
            }
        }
        return false;
    }

    /**
     * @dev Obtém badges de um agente
     */
    function getBadges(address agent) external view returns (uint8[] memory) {
        require(agents[agent].isRegistered, "Agent not registered");
        return agents[agent].badges;
    }

    /**
     * @dev Apenas owner pode forçar atualizações (para casos extremos)
     */
    function forceUpdateReputationLevel(address agent) external onlyOwner {
        require(agents[agent].isRegistered, "Agent not registered");
        _updateReputationLevel(agent);
    }

    /**
     * @dev Remove badge (só owner, para casos de correção)
     */
    function removeBadge(address agent, uint8 badgeType) external onlyOwner {
        require(agents[agent].isRegistered, "Agent not registered");

        Agent storage agentData = agents[agent];
        uint8[] storage badges = agentData.badges;

        for (uint256 i = 0; i < badges.length; i++) {
            if (badges[i] == badgeType) {
                // Remover badge do array
                for (uint256 j = i; j < badges.length - 1; j++) {
                    badges[j] = badges[j + 1];
                }
                badges.pop();
                emit BadgeRemoved(agent, badgeType, block.timestamp);
                return;
            }
        }
    }
}
