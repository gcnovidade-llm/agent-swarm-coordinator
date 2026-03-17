// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Counters.sol";

/**
 * @title AI Agent Marketplace
 * @dev Marketplace descentralizado para contratar agentes de IA
 *
 * Lacunas preenchidas:
 * - Marketplace unificado para agentes de IA (antes ficavam isolados)
 * - Sistema de reputação on-chain verificável
 * - Pagamentos seguros via escrow inteligente
 */
contract AIAGENTMARKETPLACE is Ownable, ReentrancyGuard {
    using Counters for Counters.Counter;
    IERC20 public immutable usdc;

    Counters.Counter private _contractIds;

    struct Agent {
        string name;
        string description;
        string specialization; // Ex: "Análise de Dados", "Escrita Criativa"
        address owner;
        uint256 pricePerTask; // em USDC (6 decimais)
        bool isActive;
        uint256 totalContracts;
        uint256 totalRating;
        uint256 ratingCount;
    }

    struct ServiceContract {
        uint256 id;
        address client;
        address agent;
        uint256 amount;
        string description;
        ContractStatus status;
        uint256 createdAt;
        uint256 completedAt;
        uint8 rating;
        bool isRated;
    }

    enum ContractStatus {
        Created,
        InProgress,
        Completed,
        Cancelled,
        Disputed
    }

    mapping(address => Agent) public agents;
    mapping(uint256 => ServiceContract) public contracts;
    address[] public agentAddresses;

    // Eventos
    event AgentRegistered(
        address indexed agent,
        string name,
        string specialization,
        uint256 price
    );
    event ContractCreated(
        uint256 indexed contractId,
        address indexed client,
        address indexed agent,
        uint256 amount
    );
    event ContractCompleted(uint256 indexed contractId);
    event ContractCancelled(uint256 indexed contractId);
    event ContractRated(
        uint256 indexed contractId,
        address indexed agent,
        uint8 rating
    );

    constructor(address _usdc) Ownable(msg.sender) {
        usdc = IERC20(_usdc);
    }

    /**
     * @dev Registra um novo agente no marketplace
     */
    function registerAgent(
        string memory name,
        string memory description,
        string memory specialization,
        uint256 pricePerTask
    ) external {
        require(bytes(agents[msg.sender].name).length == 0, "Agent already registered");
        require(pricePerTask > 0, "Price must be greater than 0");
        require(bytes(name).length > 0, "Name cannot be empty");

        agents[msg.sender] = Agent({
            name: name,
            description: description,
            specialization: specialization,
            owner: msg.sender,
            pricePerTask: pricePerTask,
            isActive: true,
            totalContracts: 0,
            totalRating: 0,
            ratingCount: 0
        });

        agentAddresses.push(msg.sender);

        emit AgentRegistered(msg.sender, name, specialization, pricePerTask);
    }

    /**
     * @dev Atualiza informações do agente
     */
    function updateAgent(
        string memory name,
        string memory description,
        string memory specialization,
        uint256 pricePerTask,
        bool isActive
    ) external {
        require(
            agents[msg.sender].owner == msg.sender,
            "Only agent owner can update"
        );
        require(pricePerTask > 0, "Price must be greater than 0");

        agents[msg.sender].name = name;
        agents[msg.sender].description = description;
        agents[msg.sender].specialization = specialization;
        agents[msg.sender].pricePerTask = pricePerTask;
        agents[msg.sender].isActive = isActive;
    }

    /**
     * @dev Cria um contrato de serviço
     */
    function createContract(
        address agent,
        string memory description
    ) external nonReentrant returns (uint256) {
        require(agents[agent].isActive, "Agent is not active");
        require(agent != msg.sender, "Cannot contract yourself");

        _contractIds.increment();
        uint256 contractId = _contractIds.current();
        uint256 amount = agents[agent].pricePerTask;

        // Transferir USDC para o contrato (escrow)
        bool success = usdc.transferFrom(msg.sender, address(this), amount);
        require(success, "USDC transfer failed");

        // Criar contrato
        contracts[contractId] = ServiceContract({
            id: contractId,
            client: msg.sender,
            agent: agent,
            amount: amount,
            description: description,
            status: ContractStatus.Created,
            createdAt: block.timestamp,
            completedAt: 0,
            rating: 0,
            isRated: false
        });

        // Atualizar estatísticas do agente
        agents[agent].totalContracts++;

        emit ContractCreated(contractId, msg.sender, agent, amount);

        return contractId;
    }

    /**
     * @dev Marca contrato como em progresso
     */
    function startContract(uint256 contractId) external {
        ServiceContract storage contract_ = contracts[contractId];
        require(
            contract_.agent == msg.sender || contract_.client == msg.sender,
            "Not authorized"
        );
        require(contract_.status == ContractStatus.Created, "Invalid status");

        contract_.status = ContractStatus.InProgress;
    }

    /**
     * @dev Completa um contrato
     */
    function completeContract(uint256 contractId) external nonReentrant {
        ServiceContract storage contract_ = contracts[contractId];
        require(
            contract_.agent == msg.sender || contract_.client == msg.sender,
            "Not authorized"
        );
        require(contract_.status == ContractStatus.InProgress, "Invalid status");

        contract_.status = ContractStatus.Completed;
        contract_.completedAt = block.timestamp;

        // Liberar pagamento para o agente
        bool success = usdc.transfer(contract_.agent, contract_.amount);
        require(success, "USDC transfer failed");

        emit ContractCompleted(contractId);
    }

    /**
     * @dev Cancela um contrato e devolve fundos ao cliente
     */
    function cancelContract(uint256 contractId) external nonReentrant {
        ServiceContract storage contract_ = contracts[contractId];
        require(
            contract_.client == msg.sender || msg.sender == owner(),
            "Not authorized"
        );
        require(
            contract_.status == ContractStatus.Created || contract_.status == ContractStatus.InProgress,
            "Invalid status"
        );

        contract_.status = ContractStatus.Cancelled;

        // Devolver fundos ao cliente
        bool success = usdc.transfer(contract_.client, contract_.amount);
        require(success, "USDC transfer failed");

        emit ContractCancelled(contractId);
    }

    /**
     * @dev Avalia um contrato completado
     */
    function rateContract(uint256 contractId, uint8 rating) external {
        require(rating >= 1 && rating <= 5, "Rating must be 1-5");

        ServiceContract storage contract_ = contracts[contractId];
        require(contract_.client == msg.sender, "Only client can rate");
        require(contract_.status == ContractStatus.Completed, "Contract must be completed");
        require(!contract_.isRated, "Already rated");

        contract_.rating = rating;
        contract_.isRated = true;

        // Atualizar reputação do agente
        Agent storage agent = agents[contract_.agent];
        agent.totalRating += rating;
        agent.ratingCount++;

        emit ContractRated(contractId, contract_.agent, rating);
    }

    /**
     * @dev Obtém reputação de um agente
     */
    function getAgentReputation(address agent) external view returns (
        uint256 avgRating,
        uint256 totalContracts,
        uint256 ratingCount
    ) {
        Agent memory agentInfo = agents[agent];

        if (agentInfo.ratingCount == 0) {
            return (0, agentInfo.totalContracts, 0);
        }

        uint256 avg = agentInfo.totalRating / agentInfo.ratingCount;

        return (avg, agentInfo.totalContracts, agentInfo.ratingCount);
    }

    /**
     * @dev Lista todos os agentes
     */
    function getAllAgents() external view returns (address[] memory) {
        return agentAddresses;
    }

    /**
     * @dev Obtém detalhes de um contrato
     */
    function getContract(uint256 contractId) external view returns (
        uint256 id,
        address client,
        address agent,
        uint256 amount,
        string memory description,
        ContractStatus status,
        uint256 createdAt,
        uint256 completedAt,
        uint8 rating,
        bool isRated
    ) {
        ServiceContract memory contract_ = contracts[contractId];
        return (
            contract_.id,
            contract_.client,
            contract_.agent,
            contract_.amount,
            contract_.description,
            contract_.status,
            contract_.createdAt,
            contract_.completedAt,
            contract_.rating,
            contract_.isRated
        );
    }

    /**
     * @dev Obtém número total de contratos
     */
    function getContractCount() external view returns (uint256) {
        return _contractIds.current();
    }

    /**
     * @dev Obtém contratos de um cliente
     */
    function getClientContracts(address client) external view returns (uint256[] memory) {
        uint256 count = _contractIds.current();
        uint256[] memory clientContracts = new uint256[](count);
        uint256 index = 0;

        for (uint256 i = 1; i <= count; i++) {
            if (contracts[i].client == client) {
                clientContracts[index] = i;
                index++;
            }
        }

        // Redimensionar array para tamanho correto
        uint256[] memory result = new uint256[](index);
        for (uint256 i = 0; i < index; i++) {
            result[i] = clientContracts[i];
        }

        return result;
    }

    /**
     * @dev Obtém contratos de um agente
     */
    function getAgentContracts(address agent) external view returns (uint256[] memory) {
        uint256 count = _contractIds.current();
        uint256[] memory agentContracts = new uint256[](count);
        uint256 index = 0;

        for (uint256 i = 1; i <= count; i++) {
            if (contracts[i].agent == agent) {
                agentContracts[index] = i;
                index++;
            }
        }

        // Redimensionar array
        uint256[] memory result = new uint256[](index);
        for (uint256 i = 0; i < index; i++) {
            result[i] = agentContracts[i];
        }

        return result;
    }

    /**
     * @dev Busca agentes por especialização
     */
    function searchAgentsBySpecialization(string memory specialization) external view returns (address[] memory) {
        uint256 count = 0;

        // Contar agentes com a especialização
        for (uint256 i = 0; i < agentAddresses.length; i++) {
            if (
                keccak256(bytes(agents[agentAddresses[i]].specialization)) ==
                keccak256(bytes(specialization))
            ) {
                count++;
            }
        }

        // Criar array de resultados
        address[] memory results = new address[](count);
        uint256 index = 0;

        for (uint256 i = 0; i < agentAddresses.length; i++) {
            if (
                keccak256(bytes(agents[agentAddresses[i]].specialization)) ==
                keccak256(bytes(specialization))
            ) {
                results[index] = agentAddresses[i];
                index++;
            }
        }

        return results;
    }
}
