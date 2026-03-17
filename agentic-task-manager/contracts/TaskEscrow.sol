// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title TaskEscrow
 * @dev Contrato de escrow para pagamentos de tarefas de agentes de IA
 *
 * Este contrato permite que usuários depositem recompensas para tarefas
 * que só são liberadas quando a tarefa é completada com sucesso.
 *
 * Lacunas preenchidas:
 * - Pagamentos seguros para tarefas de agentes de IA
 * - Garantia de pagamento para agentes que completam tarefas
 * - Sistema de dispute resolution
 */
contract TaskEscrow is Ownable, ReentrancyGuard {
    IERC20 public immutable usdc;

    struct Task {
        address client;          // Cliente que criou a tarefa
        address agent;           // Agente responsável
        uint256 reward;          // Recompensa em USDC
        string taskId;           // ID da tarefa (off-chain)
        TaskStatus status;
        uint256 createdAt;
        uint256 completedAt;
    }

    enum TaskStatus {
        Pending,        // Tarefa criada, agente não atribuído
        Funded,         // Depósito realizado, agente não atribuído
        Assigned,       // Agente atribuído
        Completed,      // Tarefa completada, aguardando pagamento
        Paid,           // Pagamento realizado
        Cancelled,      // Tarefa cancelada, fundos devolvidos
        Disputed        // Dispute em andamento
    }

    mapping(string => Task) public tasks;
    string[] public taskIds;

    event TaskCreated(string indexed taskId, address indexed client, uint256 reward);
    event TaskFunded(string indexed taskId, uint256 amount);
    event TaskAssigned(string indexed taskId, address indexed agent);
    event TaskCompleted(string indexed taskId, address indexed agent);
    event PaymentReleased(string indexed taskId, address indexed agent, uint256 amount);
    event TaskCancelled(string indexed taskId);
    event DisputeRaised(string indexed taskId);

    constructor(address _usdc) Ownable(msg.sender) {
        usdc = IERC20(_usdc);
    }

    /**
     * @dev Cria uma nova tarefa e transfere USDC para o contrato
     * @param taskId ID único da tarefa
     * @param reward Quantia em USDC (usar 6 decimais para USDC)
     */
    function createTask(string calldata taskId, uint256 reward) external nonReentrant {
        require(tasks[taskId].client == address(0), "Task already exists");
        require(reward > 0, "Reward must be greater than 0");

        // Transferir USDC do cliente para o contrato
        bool success = usdc.transferFrom(msg.sender, address(this), reward);
        require(success, "USDC transfer failed");

        tasks[taskId] = Task({
            client: msg.sender,
            agent: address(0),
            reward: reward,
            taskId: taskId,
            status: TaskStatus.Funded,
            createdAt: block.timestamp,
            completedAt: 0
        });

        taskIds.push(taskId);

        emit TaskCreated(taskId, msg.sender, reward);
        emit TaskFunded(taskId, reward);
    }

    /**
     * @dev Atribui uma tarefa a um agente (chamado pelo sistema off-chain)
     * @param taskId ID da tarefa
     * @param agent Endereço do agente
     */
    function assignTask(string calldata taskId, address agent) external onlyOwner {
        Task storage task = tasks[taskId];
        require(task.client != address(0), "Task does not exist");
        require(task.status == TaskStatus.Funded, "Task must be funded");
        require(agent != address(0), "Invalid agent address");

        task.agent = agent;
        task.status = TaskStatus.Assigned;

        emit TaskAssigned(taskId, agent);
    }

    /**
     * @dev Marca tarefa como completada (pode ser chamado pelo agente ou sistema)
     * @param taskId ID da tarefa
     */
    function completeTask(string calldata taskId) external {
        Task storage task = tasks[taskId];
        require(task.client != address(0), "Task does not exist");
        require(task.status == TaskStatus.Assigned, "Task must be assigned");
        require(
            msg.sender == task.agent || msg.sender == task.client || msg.sender == owner(),
            "Not authorized"
        );

        task.status = TaskStatus.Completed;
        task.completedAt = block.timestamp;

        emit TaskCompleted(taskId, task.agent);
    }

    /**
     * @dev Libera pagamento para o agente após tarefa completada
     * @param taskId ID da tarefa
     */
    function releasePayment(string calldata taskId) external nonReentrant onlyOwner {
        Task storage task = tasks[taskId];
        require(task.status == TaskStatus.Completed, "Task must be completed");

        // Transferir USDC para o agente
        bool success = usdc.transfer(task.agent, task.reward);
        require(success, "USDC transfer failed");

        task.status = TaskStatus.Paid;

        emit PaymentReleased(taskId, task.agent, task.reward);
    }

    /**
     * @dev Cancela tarefa e devolve fundos ao cliente
     * @param taskId ID da tarefa
     */
    function cancelTask(string calldata taskId) external nonReentrant onlyOwner {
        Task storage task = tasks[taskId];
        require(task.status == TaskStatus.Funded || task.status == TaskStatus.Assigned,
            "Task cannot be cancelled in current status");

        // Devolver USDC ao cliente
        bool success = usdc.transfer(task.client, task.reward);
        require(success, "USDC transfer failed");

        task.status = TaskStatus.Cancelled;

        emit TaskCancelled(taskId);
    }

    /**
     * @dev Inicia dispute sobre uma tarefa
     * @param taskId ID da tarefa
     */
    function raiseDispute(string calldata taskId) external {
        Task storage task = tasks[taskId];
        require(task.status == TaskStatus.Completed, "Task must be completed");
        require(
            msg.sender == task.client || msg.sender == task.agent,
            "Not authorized"
        );

        task.status = TaskStatus.Disputed;

        emit DisputeRaised(taskId);
    }

    /**
     * @dev Resolve dispute (pode favorecer cliente ou agente)
     * @param taskId ID da tarefa
     * @param favorAgent Se true, paga agente; se false, devolve ao cliente
     */
    function resolveDispute(string calldata taskId, bool favorAgent) external nonReentrant onlyOwner {
        Task storage task = tasks[taskId];
        require(task.status == TaskStatus.Disputed, "Task must be in dispute");

        if (favorAgent) {
            // Pagar agente
            bool success = usdc.transfer(task.agent, task.reward);
            require(success, "USDC transfer failed");
            task.status = TaskStatus.Paid;
            emit PaymentReleased(taskId, task.agent, task.reward);
        } else {
            // Devolver ao cliente
            bool success = usdc.transfer(task.client, task.reward);
            require(success, "USDC transfer failed");
            task.status = TaskStatus.Cancelled;
        }
    }

    /**
     * @dev Retorna informações de uma tarefa
     * @param taskId ID da tarefa
     */
    function getTask(string calldata taskId) external view returns (
        address client,
        address agent,
        uint256 reward,
        string memory taskIdRet,
        TaskStatus status,
        uint256 createdAt,
        uint256 completedAt
    ) {
        Task memory task = tasks[taskId];
        return (
            task.client,
            task.agent,
            task.reward,
            task.taskId,
            task.status,
            task.createdAt,
            task.completedAt
        );
    }

    /**
     * @dev Retorna número total de tarefas
     */
    function getTaskCount() external view returns (uint256) {
        return taskIds.length;
    }
}
