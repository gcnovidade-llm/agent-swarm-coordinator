const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying AI Agent Marketplace...");

  // Endereço do USDC na Base
  const usdcAddress = "0x833589fCD6eDb6E08f4c7C32D4f71b54bDA02913";

  const Marketplace = await hre.ethers.getContractFactory("AIAGENTMARKETPLACE");
  const marketplace = await Marketplace.deploy(usdcAddress);

  await marketplace.deployed();

  console.log("✅ Marketplace deployed to:", marketplace.address);
  console.log("📋 USDC Address:", usdcAddress);

  // Wait for a few block confirmations
  console.log("⏳ Waiting for block confirmations...");
  await marketplace.deployTransaction.wait(5);

  console.log("🎉 Deployment confirmed!");

  // Verification instruction
  console.log("\n📝 To verify on BaseScan:");
  console.log(
    `npx hardhat verify --network base ${marketplace.address} ${usdcAddress}`
  );
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
