// scripts/deployAll.js
// Deploy ทุกอย่างในครั้งเดียว: MeeToken → GameReward → Fund Pool
// รัน: node scripts/deployAll.js
// จะเขียน address ใหม่ลง .env อัตโนมัติ

import { ethers } from "ethers";
import dotenv from "dotenv";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

dotenv.config();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const RPC_URL    = process.env.MEECHAINRPCURL || "http://127.0.0.1:5005";
const PK         = process.env.PRIVATE_KEY;
const FUND_AMT   = process.env.FUND_AMOUNT || "10000"; // MEE เข้า pool

if (!PK) { console.error("❌ PRIVATE_KEY ไม่ได้ตั้งค่า"); process.exit(1); }

function loadArtifact(name) {
  const p = path.join(__dirname, `../artifacts/contracts/${name}.sol/${name}.json`);
  if (!existsSync(p)) {
    console.error(`❌ ไม่พบ artifact: ${p}`);
    console.error("   รัน: npx hardhat compile --config hardhat.config.cjs");
    process.exit(1);
  }
  return JSON.parse(readFileSync(p, "utf8"));
}

// อัปเดต .env file
function updateEnv(key, value) {
  const envPath = path.join(__dirname, "../.env");
  let content = existsSync(envPath) ? readFileSync(envPath, "utf8") : "";

  const regex = new RegExp(`^#?${key}=.*$`, "m");
  const newLine = `${key}=${value}`;

  if (regex.test(content)) {
    content = content.replace(regex, newLine);
  } else {
    content += `\n${newLine}`;
  }
  writeFileSync(envPath, content);
  console.log(`   📝 .env updated: ${key}=${value}`);
}

async function main() {
  console.log("\n═══════════════════════════════════════════");
  console.log("  MeeChain — Deploy All Contracts");
  console.log(`  RPC: ${RPC_URL}`);
  console.log("═══════════════════════════════════════════\n");

  const provider = new ethers.providers.StaticJsonRpcProvider(
    { url: RPC_URL, timeout: 30000 },
    { chainId: 13390, name: "meechain" }
  );

  // ตรวจ node
  try {
    const block = await provider.getBlockNumber();
    console.log(`✅ RPC OK — block #${block}\n`);
  } catch (e) {
    console.error("❌ ต่อ RPC ไม่ได้:", e.message);
    console.error("   ตรวจสอบว่า hardhat node รันอยู่ที่ port 5005");
    process.exit(1);
  }

  const wallet = new ethers.Wallet(PK, provider);
  const balance = await provider.getBalance(wallet.address);
  console.log(`📬 Deployer: ${wallet.address}`);
  console.log(`💰 Balance:  ${ethers.utils.formatEther(balance)} ETH\n`);

  if (balance.isZero()) {
    console.error("❌ Deployer มี ETH = 0");
    console.error("   ตรวจสอบ hardhat.config.cjs ว่าใส่ accounts + balance แล้ว");
    process.exit(1);
  }

  // ── Step 1: Deploy MeeToken ──────────────────────────────
  console.log("─────────────────────────────────────────");
  console.log("Step 1: Deploy MeeToken");
  console.log("─────────────────────────────────────────");

  const tokenArt = loadArtifact("MeeToken");
  const tokenFactory = new ethers.ContractFactory(tokenArt.abi, tokenArt.bytecode, wallet);

  const INITIAL_SUPPLY = 1_000_000; // 1M MEE
  const meeToken = await tokenFactory.deploy(INITIAL_SUPPLY);
  await meeToken.deployed();

  const tokenAddr = meeToken.address;
  console.log(`✅ MeeToken deployed: ${tokenAddr}`);

  const totalSupply = await meeToken.totalSupply();
  console.log(`   Total Supply: ${ethers.utils.formatUnits(totalSupply, 18)} MEE`);

  updateEnv("TOKEN_ADDRESS", tokenAddr);
  console.log();

  // ── Step 2: Deploy GameReward ────────────────────────────
  console.log("─────────────────────────────────────────");
  console.log("Step 2: Deploy GameReward");
  console.log("─────────────────────────────────────────");

  const rewardArt = loadArtifact("GameReward");
  const rewardFactory = new ethers.ContractFactory(rewardArt.abi, rewardArt.bytecode, wallet);

  const gameReward = await rewardFactory.deploy(tokenAddr);
  await gameReward.deployed();

  const rewardAddr = gameReward.address;
  console.log(`✅ GameReward deployed: ${rewardAddr}`);
  updateEnv("GAME_REWARD_ADDRESS", rewardAddr);
  console.log();

  // ── Step 3: Fund reward pool ─────────────────────────────
  console.log("─────────────────────────────────────────");
  console.log(`Step 3: Fund Pool (${FUND_AMT} MEE)`);
  console.log("─────────────────────────────────────────");

  const amount = ethers.utils.parseUnits(FUND_AMT, 18);
  const tx = await meeToken.transfer(rewardAddr, amount);
  await tx.wait();
  console.log(`✅ tx: ${tx.hash}`);

  const poolBal = await meeToken.balanceOf(rewardAddr);
  console.log(`🏦 Pool balance: ${ethers.utils.formatUnits(poolBal, 18)} MEE`);

  const ownerBal = await meeToken.balanceOf(wallet.address);
  console.log(`👛 Owner balance: ${ethers.utils.formatUnits(ownerBal, 18)} MEE`);
  console.log();

  // ── Step 4: Verify contract config ──────────────────────
  console.log("─────────────────────────────────────────");
  console.log("Step 4: Verify GameReward config");
  console.log("─────────────────────────────────────────");

  const daily   = await gameReward.dailyClaimAmount();
  const coinR   = await gameReward.coinReward();
  const stageR  = await gameReward.stageReward();
  const chestR  = await gameReward.chestReward();
  const maxD    = await gameReward.maxDailyEarn();

  console.log(`✅ dailyClaim  : ${ethers.utils.formatUnits(daily,  18)} MEE`);
  console.log(`✅ coinReward  : ${ethers.utils.formatUnits(coinR,  18)} MEE`);
  console.log(`✅ stageReward : ${ethers.utils.formatUnits(stageR, 18)} MEE`);
  console.log(`✅ chestReward : ${ethers.utils.formatUnits(chestR, 18)} MEE`);
  console.log(`✅ maxDailyEarn: ${ethers.utils.formatUnits(maxD,   18)} MEE`);
  console.log();

  // ── Summary ──────────────────────────────────────────────
  console.log("═══════════════════════════════════════════");
  console.log("  🎉 Deploy ทุกอย่างสำเร็จ!");
  console.log("═══════════════════════════════════════════");
  console.log(`  TOKEN_ADDRESS       = ${tokenAddr}`);
  console.log(`  GAME_REWARD_ADDRESS = ${rewardAddr}`);
  console.log(`  Pool balance        = ${ethers.utils.formatUnits(poolBal, 18)} MEE`);
  console.log();
  console.log("  ขั้นตอนต่อไป:");
  console.log("  1. node server.js");
  console.log("  2. curl http://localhost:3001/api/health");
  console.log("  3. node scripts/test-reward-flow.js");
  console.log("═══════════════════════════════════════════\n");
}

main().catch(e => {
  console.error("\n❌ Deploy failed:", e.message);
  process.exit(1);
});