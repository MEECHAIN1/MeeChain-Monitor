import { ethers } from "ethers";
import dotenv from "dotenv";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const RPC_URL  = process.env.MEECHAINRPCURL || "http://rpc.meechain.run.place:5005";
const PK       = process.env.PRIVATE_KEY;
const TOKEN    = process.env.TOKEN_ADDRESS;

if (!PK)    { console.error("❌ PRIVATE_KEY ไม่ได้ตั้งค่า"); process.exit(1); }
if (!TOKEN) { console.error("❌ TOKEN_ADDRESS ไม่ได้ตั้งค่า"); process.exit(1); }

async function main() {
  const provider = new ethers.providers.StaticJsonRpcProvider(
    { url: RPC_URL, timeout: 30000 },
    { chainId: 13390, name: "meechain" }
  );
  const wallet = new ethers.Wallet(PK, provider);
  console.log("📬 Deployer:", wallet.address);

  // โหลด artifact ที่ compile แล้ว
  const artifactPath = path.join(__dirname, "../artifacts/contracts/GameReward.sol/GameReward.json");
  const artifact = JSON.parse(readFileSync(artifactPath, "utf8"));

  const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, wallet);
  console.log("🚀 Deploying GameReward...");
  const contract = await factory.deploy(TOKEN);
  await contract.deployed();

  console.log("✅ GameReward deployed:", contract.address);
  console.log("");
  console.log("เพิ่มใน .env:");
  console.log(`GAME_REWARD_ADDRESS=${contract.address}`);
  console.log("");
  console.log("📦 ส่ง MEE เข้า reward pool ก่อนใช้งาน:");
  console.log(`  npx hardhat run scripts/fundPool.js --network meechain`);
}

main().catch(e => { console.error("❌", e.message); process.exit(1); });
