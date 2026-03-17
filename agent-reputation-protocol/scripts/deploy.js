const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying Agent Reputation Protocol...");

  const ReputationRegistry = await hre.ethers.getContractFactory(
    "AgentReputationRegistry"
  );
  const registry = await ReputationRegistry.deploy();

  await registry.deployed();

  console.log("✅ ReputationRegistry deployed to:", registry.address);

  // Wait for block confirmations
  console.log("⏳ Waiting for block confirmations...");
  await registry.deployTransaction.wait(5);

  console.log("🎉 Deployment confirmed!");

  // Verification instruction
  console.log("\n📝 To verify on BaseScan:");
  console.log(`npx hardhat verify --network base ${registry.address}`);

  // Example: Register an agent
  console.log("\n📋 Example: Register an agent");
  const registerTx = await registry.registerAgent(
    "Claude Sonnet 4.6",
    "analysis",
    ethers.utils.toUtf8Bytes(JSON.stringify({ capabilities: ["data", "research"] }))
  );
  await registerTx.wait();
  console.log("✅ Agent registered successfully!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
