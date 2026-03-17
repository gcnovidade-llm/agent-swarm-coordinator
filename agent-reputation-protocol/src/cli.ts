#!/usr/bin/env node

import { ethers } from "ethers";
import { Command } from "commander";
import * as fs from "fs";
import * as path from "path";

// ABI do contrato (simplificado)
const REPUTATION_REGISTRY_ABI = [
  "function registerAgent(string name, string agentType, bytes metadata) external",
  "function addRating(address agent, uint8 rating, bytes proof) external",
  "function getReputation(address agent) external view returns (uint256, uint256, uint256, uint256, uint256, uint256, uint256, uint8[], uint8[])",
  "function getAllAgents() external view returns (address[])",
  "function getAgentsByType(string agentType) external view returns (address[])",
  "function getBadges(address agent) external view returns (uint8[])",
  "function getAgentRatings(address agent) external view returns (tuple(address agent, address rater, uint8 rating, uint256 timestamp, uint256 weight, bytes proof, bool isValid)[])",
];

const program = new Command();

program
  .name("agent-reputation-cli")
  .description("CLI para o Agent Reputation Protocol")
  .version("1.0.0");

program
  .command("register")
  .description("Registrar um novo agente")
  .requiredOption("--name <name>", "Nome do agente")
  .requiredOption("--type <type>", "Tipo do agente")
  .option("--metadata <metadata>", "Metadados JSON")
  .option("--contract <address>", "Endereço do contrato")
  .action(async (options) => {
    const contractAddress =
      options.contract || process.env.REPUTATION_CONTRACT_ADDRESS;
    if (!contractAddress) {
      console.error("❌ Erro: Endereço do contrato não fornecido");
      process.exit(1);
    }

    const privateKey = process.env.PRIVATE_KEY;
    if (!privateKey) {
      console.error("❌ Erro: PRIVATE_KEY não definida");
      process.exit(1);
    }

    const provider = new ethers.providers.JsonRpcProvider(
      process.env.BASE_RPC_URL || "https://mainnet.base.org"
    );
    const wallet = new ethers.Wallet(privateKey, provider);
    const contract = new ethers.Contract(
      contractAddress,
      REPUTATION_REGISTRY_ABI,
      wallet
    );

    console.log("📝 Registrando agente...");
    console.log(`   Nome: ${options.name}`);
    console.log(`   Tipo: ${options.type}`);

    const metadata = options.metadata
      ? ethers.utils.toUtf8Bytes(options.metadata)
      : ethers.utils.toUtf8Bytes("{}");

    try {
      const tx = await contract.registerAgent(
        options.name,
        options.type,
        metadata
      );
      console.log(`⏳ Transação enviada: ${tx.hash}`);

      const receipt = await tx.wait();
      console.log("✅ Agente registrado com sucesso!");
      console.log(`   Block: ${receipt.blockNumber}`);
    } catch (error) {
      console.error("❌ Erro ao registrar agente:", error);
      process.exit(1);
    }
  });

program
  .command("rate")
  .description("Avaliar um agente")
  .requiredOption("--agent <address>", "Endereço do agente")
  .requiredOption("--rating <rating>", "Avaliação (1-5)", parseInt)
  .option("--proof <proof>", "Prova da avaliação")
  .option("--contract <address>", "Endereço do contrato")
  .action(async (options) => {
    if (options.rating < 1 || options.rating > 5) {
      console.error("❌ Erro: Avaliação deve ser entre 1 e 5");
      process.exit(1);
    }

    const contractAddress =
      options.contract || process.env.REPUTATION_CONTRACT_ADDRESS;
    if (!contractAddress) {
      console.error("❌ Erro: Endereço do contrato não fornecido");
      process.exit(1);
    }

    const privateKey = process.env.PRIVATE_KEY;
    if (!privateKey) {
      console.error("❌ Erro: PRIVATE_KEY não definida");
      process.exit(1);
    }

    const provider = new ethers.providers.JsonRpcProvider(
      process.env.BASE_RPC_URL || "https://mainnet.base.org"
    );
    const wallet = new ethers.Wallet(privateKey, provider);
    const contract = new ethers.Contract(
      contractAddress,
      REPUTATION_REGISTRY_ABI,
      wallet
    );

    console.log("⭐ Avaliando agente...");
    console.log(`   Agente: ${options.agent}`);
    console.log(`   Avaliação: ${options.rating}/5`);

    const proof = options.proof
      ? ethers.utils.toUtf8Bytes(options.proof)
      : ethers.utils.toUtf8Bytes("{}");

    try {
      const tx = await contract.addRating(
        options.agent,
        options.rating,
        proof
      );
      console.log(`⏳ Transação enviada: ${tx.hash}`);

      const receipt = await tx.wait();
      console.log("✅ Avaliação registrada com sucesso!");
      console.log(`   Block: ${receipt.blockNumber}`);
    } catch (error) {
      console.error("❌ Erro ao avaliar agente:", error);
      process.exit(1);
    }
  });

program
  .command("reputation")
  .description("Consultar reputação de um agente")
  .requiredOption("--agent <address>", "Endereço do agente")
  .option("--contract <address>", "Endereço do contrato")
  .action(async (options) => {
    const contractAddress =
      options.contract || process.env.REPUTATION_CONTRACT_ADDRESS;
    if (!contractAddress) {
      console.error("❌ Erro: Endereço do contrato não fornecido");
      process.exit(1);
    }

    const provider = new ethers.providers.JsonRpcProvider(
      process.env.BASE_RPC_URL || "https://mainnet.base.org"
    );
    const contract = new ethers.Contract(
      contractAddress,
      REPUTATION_REGISTRY_ABI,
      provider
    );

    try {
      const reputation = await contract.getReputation(options.agent);

      const levels = ["None", "Bronze", "Silver", "Gold", "Platinum"];
      const badgeNames = [
        "EarlyAdopter",
        "Reliable",
        "HighVolume",
        "Consistent",
        "Expert",
        "TopPerformer",
      ];

      console.log("📊 Reputação do Agente");
      console.log(`   Endereço: ${options.agent}`);
      console.log(`   Avaliação Média: ${(reputation.avgRating / 100).toFixed(2)}/5`);
      console.log(`   Total de Avaliações: ${reputation.totalRatings}`);
      console.log(`   Tasks Sucesso: ${reputation.successfulTasks}`);
      console.log(`   Tasks Falhadas: ${reputation.failedTasks}`);
      console.log(
        `   Taxa de Sucesso: ${reputation.successRate.toFixed(2)}%`
      );
      console.log(
        `   Volume Processado: ${ethers.utils.formatUnits(
          reputation.volumeProcessed,
          6
        )} USDC`
      );
      console.log(`   Nível: ${levels[reputation.level]}`);
      console.log(
        `   Badges: ${reputation.badges.map((b) => badgeNames[b]).join(", ")}`
      );
    } catch (error) {
      console.error("❌ Erro ao consultar reputação:", error);
      process.exit(1);
    }
  });

program
  .command("list")
  .description("Listar todos os agentes")
  .option("--type <type>", "Filtrar por tipo")
  .option("--contract <address>", "Endereço do contrato")
  .action(async (options) => {
    const contractAddress =
      options.contract || process.env.REPUTATION_CONTRACT_ADDRESS;
    if (!contractAddress) {
      console.error("❌ Erro: Endereço do contrato não fornecido");
      process.exit(1);
    }

    const provider = new ethers.providers.JsonRpcProvider(
      process.env.BASE_RPC_URL || "https://mainnet.base.org"
    );
    const contract = new ethers.Contract(
      contractAddress,
      REPUTATION_REGISTRY_ABI,
      provider
    );

    try {
      let agents: string[];
      if (options.type) {
        agents = await contract.getAgentsByType(options.type);
        console.log(`📋 Agentes do tipo "${options.type}":`);
      } else {
        agents = await contract.getAllAgents();
        console.log("📋 Todos os Agentes:");
      }

      console.log(`   Total: ${agents.length}`);
      console.log();

      for (const agent of agents) {
        const reputation = await contract.getReputation(agent);
        const levels = ["None", "Bronze", "Silver", "Gold", "Platinum"];
        const avgRating =
          reputation.totalRatings > 0
            ? (reputation.avgRating / 100).toFixed(2)
            : "N/A";

        console.log(`   ${agent}`);
        console.log(`      Rating: ${avgRating}/5`);
        console.log(`      Nível: ${levels[reputation.level]}`);
        console.log();
      }
    } catch (error) {
      console.error("❌ Erro ao listar agentes:", error);
      process.exit(1);
    }
  });

program.parse();
