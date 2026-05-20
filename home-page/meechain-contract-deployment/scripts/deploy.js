import hre from "hardhat";
import dotenv from "dotenv";
dotenv.config();

async function main() {
  const { ethers } = hre;

  const [deployer] = await ethers.getSigners();
  console.log("Deploying with account:", deployer.address);

  const balance = await deployer.getBalance();
  console.log("Account balance:", ethers.utils.formatEther(balance), "MEE");

  const MeeToken = await ethers.getContractFactory("MeeChainToken");
  console.log("Deploying MeeToken...");
  const token = await MeeToken.deploy();
  await token.deployed();

  console.log("MeeToken deployed to:", token.address);
  console.log("\nUpdate your .env file:");
  console.log(`TOKEN_ADDRESS=${token.address}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
