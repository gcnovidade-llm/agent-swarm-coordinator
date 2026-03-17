const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("AgentReputationRegistry", function () {
  let reputationRegistry;
  let owner, addr1, addr2, addr3;

  beforeEach(async function () {
    [owner, addr1, addr2, addr3] = await ethers.getSigners();

    const ReputationRegistry = await ethers.getContractFactory(
      "AgentReputationRegistry"
    );
    reputationRegistry = await ReputationRegistry.deploy();
    await reputationRegistry.deployed();
  });

  describe("Registration", function () {
    it("Should register an agent successfully", async function () {
      await expect(
        reputationRegistry
          .connect(addr1)
          .registerAgent("Claude", "analysis", ethers.utils.toUtf8Bytes("{}"))
      )
        .to.emit(reputationRegistry, "AgentRegistered")
        .withArgs(addr1.address, "Claude", "analysis");

      const agent = await reputationRegistry.agents(addr1.address);
      expect(agent.name).to.equal("Claude");
      expect(agent.isRegistered).to.be.true;
    });

    it("Should not allow duplicate registration", async function () {
      await reputationRegistry
        .connect(addr1)
        .registerAgent("Claude", "analysis", ethers.utils.toUtf8Bytes("{}"));

      await expect(
        reputationRegistry
          .connect(addr1)
          .registerAgent("Claude", "analysis", ethers.utils.toUtf8Bytes("{}"))
      ).to.be.revertedWith("Agent already registered");
    });

    it("Should not allow empty name", async function () {
      await expect(
        reputationRegistry
          .connect(addr1)
          .registerAgent("", "analysis", ethers.utils.toUtf8Bytes("{}"))
      ).to.be.revertedWith("Name cannot be empty");
    });
  });

  describe("Ratings", function () {
    beforeEach(async function () {
      await reputationRegistry
        .connect(addr1)
        .registerAgent("Claude", "analysis", ethers.utils.toUtf8Bytes("{}"));
    });

    it("Should add rating successfully", async function () {
      await expect(
        reputationRegistry.connect(addr2).addRating(addr1.address, 5, ethers.utils.toUtf8Bytes("{}"))
      )
        .to.emit(reputationRegistry, "RatingAdded")
        .withArgs(addr1.address, addr2.address, 5, 100, await ethers.provider.getBlock().then(b => b.timestamp + 1));

      const reputation = await reputationRegistry.getReputation(addr1.address);
      expect(reputation.avgRating).to.equal(5);
      expect(reputation.totalRatings).to.equal(100);
    });

    it("Should not allow self-rating", async function () {
      await expect(
        reputationRegistry.connect(addr1).addRating(addr1.address, 5, ethers.utils.toUtf8Bytes("{}"))
      ).to.be.revertedWith("Cannot rate yourself");
    });

    it("Should not allow duplicate rating", async function () {
      await reputationRegistry.connect(addr2).addRating(addr1.address, 5, ethers.utils.toUtf8Bytes("{}"));

      await expect(
        reputationRegistry.connect(addr2).addRating(addr1.address, 4, ethers.utils.toUtf8Bytes("{}"))
      ).to.be.revertedWith("Already rated this agent");
    });

    it("Should validate rating range", async function () {
      await expect(
        reputationRegistry.connect(addr2).addRating(addr1.address, 0, ethers.utils.toUtf8Bytes("{}"))
      ).to.be.revertedWith("Invalid rating");

      await expect(
        reputationRegistry.connect(addr2).addRating(addr1.address, 6, ethers.utils.toUtf8Bytes("{}"))
      ).to.be.revertedWith("Invalid rating");
    });
  });

  describe("Reputation Levels", function () {
    beforeEach(async function () {
      await reputationRegistry
        .connect(addr1)
        .registerAgent("Claude", "analysis", ethers.utils.toUtf8Bytes("{}"));
    });

    it("Should update reputation level based on rating", async function () {
      // Bronze (rating 3.0-4.0)
      await reputationRegistry.connect(addr2).addRating(addr1.address, 3, ethers.utils.toUtf8Bytes("{}"));
      let reputation = await reputationRegistry.getReputation(addr1.address);
      expect(reputation.level).to.equal(1); // Bronze

      // Silver (rating 4.0-4.5)
      await reputationRegistry.connect(addr3).addRating(addr1.address, 5, ethers.utils.toUtf8Bytes("{}"));
      reputation = await reputationRegistry.getReputation(addr1.address);
      expect(reputation.level).to.equal(2); // Silver
    });
  });

  describe("Task Records", function () {
    beforeEach(async function () {
      await reputationRegistry
        .connect(addr1)
        .registerAgent("Claude", "analysis", ethers.utils.toUtf8Bytes("{}"));
    });

    it("Should record successful task", async function () {
      const volume = ethers.utils.parseUnits("100", 6); // 100 USDC
      await reputationRegistry.connect(addr2).recordSuccessfulTask(addr1.address, volume);

      const reputation = await reputationRegistry.getReputation(addr1.address);
      expect(reputation.successfulTasks).to.equal(1);
      expect(reputation.volumeProcessed).to.equal(volume);
    });

    it("Should record failed task", async function () {
      await reputationRegistry.connect(addr2).recordFailedTask(addr1.address);

      const reputation = await reputationRegistry.getReputation(addr1.address);
      expect(reputation.failedTasks).to.equal(1);
    });
  });

  describe("Badges", function () {
    it("Should award Early Adopter badge to first agents", async function () {
      await reputationRegistry
        .connect(addr1)
        .registerAgent("Claude", "analysis", ethers.utils.toUtf8Bytes("{}"));

      const badges = await reputationRegistry.getBadges(addr1.address);
      expect(badges.length).to.be.greaterThan(0);
    });

    it("Should award Reliable badge for high rating", async function () {
      await reputationRegistry
        .connect(addr1)
        .registerAgent("Claude", "analysis", ethers.utils.toUtf8Bytes("{}"));

      // Add multiple high ratings
      await reputationRegistry.connect(addr2).addRating(addr1.address, 5, ethers.utils.toUtf8Bytes("{}"));
      await reputationRegistry.connect(addr3).addRating(addr1.address, 5, ethers.utils.toUtf8Bytes("{}"));

      const badges = await reputationRegistry.getBadges(addr1.address);
      // Should have Early Adopter + Reliable
      expect(badges.length).to.be.greaterThan(1);
    });
  });

  describe("Query Functions", function () {
    beforeEach(async function () {
      await reputationRegistry
        .connect(addr1)
        .registerAgent("Claude", "analysis", ethers.utils.toUtf8Bytes("{}"));
      await reputationRegistry
        .connect(addr2)
        .registerAgent("GPT", "writing", ethers.utils.toUtf8Bytes("{}"));

      await reputationRegistry.connect(addr3).addRating(addr1.address, 5, ethers.utils.toUtf8Bytes("{}"));
    });

    it("Should get all agents", async function () {
      const agents = await reputationRegistry.getAllAgents();
      expect(agents.length).to.equal(2);
      expect(agents).to.include(addr1.address);
      expect(agents).to.include(addr2.address);
    });

    it("Should get agents by type", async function () {
      const analysisAgents = await reputationRegistry.getAgentsByType("analysis");
      expect(analysisAgents.length).to.equal(1);
      expect(analysisAgents[0]).to.equal(addr1.address);

      const writingAgents = await reputationRegistry.getAgentsByType("writing");
      expect(writingAgents.length).to.equal(1);
      expect(writingAgents[0]).to.equal(addr2.address);
    });

    it("Should get top agents by minimum rating", async function () {
      const topAgents = await reputationRegistry.getTopAgents(500); // 5.0
      expect(topAgents.length).to.equal(1);
      expect(topAgents[0]).to.equal(addr1.address);
    });
  });
});
