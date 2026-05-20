import { ethers } from "ethers";
import dotenv from "dotenv";
import { readFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const rpcUrl = process.env.MEECHAINRPCURL || "https://rpc.meechain.run.place:5005";
  const provider = new ethers.providers.StaticJsonRpcProvider(
    { url: rpcUrl, timeout: 30000 },
    { chainId: 13390, name: "meechain" }
  );

  if (!process.env.PRIVATE_KEY) throw new Error("Missing PRIVATE_KEY in .env");
  const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);

  console.log("Deploying with account:", wallet.address);
  const balance = await wallet.getBalance();
  console.log("Account balance:", ethers.utils.formatEther(balance), "MEE");

  const artifactPath = path.join(__dirname, "../artifacts/contracts/MeeToken.sol/MeeChainToken.json");
  const artifact = JSON.parse(readFileSync(artifactPath, "utf8"));

  const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, wallet);
  console.log("Deploying MeeChainToken...");
  const token = await factory.deploy();
  await token.deployed();

  console.log("\nMeeChainToken deployed to:", token.address);
  console.log("Update your .env file:");
  console.log(`TOKEN_ADDRESS=${token.address}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
