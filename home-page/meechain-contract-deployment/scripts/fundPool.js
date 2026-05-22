import { ethers } from "ethers";
import dotenv from "dotenv";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

dotenv.config();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const RPC_URL = process.env.MEECHAINRPCURL || "http://63.141.252.124:5005";
const PK      = process.env.PRIVATE_KEY;
const TOKEN   = process.env.TOKEN_ADDRESS;
const REWARD  = process.env.GAME_REWARD_ADDRESS;
const AMOUNT  = process.env.FUND_AMOUNT || "100000"; // 100,000 MEE default

async function main() {
  if (!PK || !TOKEN || !REWARD) {
    console.error("❌ ต้องตั้งค่า PRIVATE_KEY, TOKEN_ADDRESS, GAME_REWARD_ADDRESS");
    process.exit(1);
  }

  const provider = new ethers.providers.StaticJsonRpcProvider(
    { url: RPC_URL, timeout: 30000 },
    { chainId: 13390, name: "meechain" }
  );
  const wallet = new ethers.Wallet(PK, provider);

  const tokenArtifact = JSON.parse(readFileSync(
    path.join(__dirname, "../artifacts/contracts/MeeToken.sol/MeeToken.json"), "utf8"
  ));
  const token = new ethers.Contract(TOKEN, tokenArtifact.abi, wallet);

  const amount = ethers.utils.parseUnits(AMOUNT, 18);
  console.log(`💸 ส่ง ${AMOUNT} MEE → GameReward pool...`);
  const tx = await token.transfer(REWARD, amount);
  await tx.wait();
  console.log("✅ tx:", tx.hash);

  const bal = await token.balanceOf(REWARD);
  console.log("🏦 Pool balance:", ethers.utils.formatUnits(bal, 18), "MEE");
}

main().catch(e => { console.error("❌", e.message); process.exit(1); });
