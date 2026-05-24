import express from "express";
import https from "https";
import { ethers } from "ethers";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { readFileSync, existsSync } from "fs";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app       = express();
const port      = parseInt(process.env.PORT || "5000");
const httpsPort = parseInt(process.env.HTTPS_PORT || "3443");
const RPC_URL   = process.env.MEECHAINRPCURL || "http://rpc.meechain.run.place:5005/";
const CHAIN_ID  = 13390;

app.use(express.json());
app.use(express.static(path.join(__dirname, "dashboard")));

// CORS สำหรับ home-page
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Content-Type,Authorization");
  res.header("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  if (req.method === "OPTIONS") return res.sendStatus(200);
  next();
});

// ─── Provider & Wallet ─────────────────────────────────────────────────────
function getProvider() {
  return new ethers.providers.StaticJsonRpcProvider(
    { url: RPC_URL, timeout: 15000 },
    { chainId: CHAIN_ID, name: "meechain" }
  );
}

function getWallet() {
  if (!process.env.PRIVATE_KEY) throw new Error("PRIVATE_KEY not set");
  return new ethers.Wallet(process.env.PRIVATE_KEY, getProvider());
}

// ─── Load Contract ABI ─────────────────────────────────────────────────────
function loadAbi(name) {
  const p = path.join(__dirname, `artifacts/contracts/${name}.sol/${name}.json`);
  if (!existsSync(p)) return null;
  return JSON.parse(readFileSync(p, "utf8")).abi;
}

function getGameRewardContract(signerOrProvider) {
  const addr = process.env.GAME_REWARD_ADDRESS;
  if (!addr) return null;
  const abi = loadAbi("GameReward");
  if (!abi) return null;
  return new ethers.Contract(addr, abi, signerOrProvider);
}

function getMeeTokenContract(signerOrProvider) {
  const addr = process.env.TOKEN_ADDRESS;
  if (!addr) return null;
  const abi = loadAbi("MeeToken");
  if (!abi) return null;
  return new ethers.Contract(addr, abi, signerOrProvider);
}

// ─── Rate Limit (simple in-memory) ────────────────────────────────────────
const rateLimitMap = new Map(); // address → { count, resetAt }
function checkRateLimit(address, maxPerMin = 30) {
  const now = Date.now();
  const key = address.toLowerCase();
  const entry = rateLimitMap.get(key) || { count: 0, resetAt: now + 60000 };
  if (now > entry.resetAt) { entry.count = 0; entry.resetAt = now + 60000; }
  entry.count++;
  rateLimitMap.set(key, entry);
  return entry.count <= maxPerMin;
}

// ═══════════════════════════════════════════════════════════════════════════
// HEALTH & NETWORK
// ═══════════════════════════════════════════════════════════════════════════

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    chain: "meechain",
    chainId: CHAIN_ID,
    gameReward: !!process.env.GAME_REWARD_ADDRESS,
    meeToken: !!process.env.TOKEN_ADDRESS,
  });
});

app.get("/api/network", async (req, res) => {
  try {
    const provider = getProvider();
    const blockNumber = await provider.getBlockNumber();
    let peerCount = null;
    try {
      const r = await fetch(RPC_URL, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", method: "net_peerCount", params: [], id: 1 }),
      });
      const j = await r.json();
      peerCount = j.result ? parseInt(j.result, 16) : null;
    } catch (_) {}
    let gasPrice = null;
    try { gasPrice = ethers.utils.formatUnits(await provider.getGasPrice(), "gwei"); } catch (_) {}
    res.json({ blockNumber, chainId: CHAIN_ID, chainName: "meechain", peerCount, gasPrice, rpc: RPC_URL, timestamp: new Date().toISOString() });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ═══════════════════════════════════════════════════════════════════════════
// BLOCKS & TXS
// ═══════════════════════════════════════════════════════════════════════════

app.get("/api/blocks", async (req, res) => {
  try {
    const provider = getProvider();
    const latest = await provider.getBlockNumber();
    const count = Math.min(parseInt(req.query.count) || 10, 20);
    const nums = Array.from({ length: count }, (_, i) => latest - i).filter(n => n >= 0);
    const blocks = await Promise.all(nums.map(n => provider.getBlock(n).catch(() => null)));
    res.json({ latest, blocks: blocks.filter(Boolean).map(b => ({
      number: b.number, hash: b.hash, timestamp: b.timestamp,
      txCount: b.transactions.length, gasUsed: b.gasUsed?.toString() || "0",
      gasLimit: b.gasLimit?.toString() || "0", miner: b.miner, parentHash: b.parentHash,
    })) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get("/api/block/:number", async (req, res) => {
  try {
    const provider = getProvider();
    const tag = req.params.number === "latest" ? "latest" : parseInt(req.params.number);
    const block = await provider.getBlockWithTransactions(tag);
    if (!block) return res.status(404).json({ error: "Block not found" });
    res.json({
      number: block.number, hash: block.hash, timestamp: block.timestamp,
      miner: block.miner, gasUsed: block.gasUsed?.toString(), gasLimit: block.gasLimit?.toString(),
      parentHash: block.parentHash,
      transactions: block.transactions.slice(0, 20).map(tx => ({
        hash: tx.hash, from: tx.from, to: tx.to,
        value: ethers.utils.formatEther(tx.value),
        gasPrice: tx.gasPrice ? ethers.utils.formatUnits(tx.gasPrice, "gwei") : null,
      })),
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get("/api/tx/:hash", async (req, res) => {
  try {
    const provider = getProvider();
    const [tx, receipt] = await Promise.all([
      provider.getTransaction(req.params.hash),
      provider.getTransactionReceipt(req.params.hash).catch(() => null),
    ]);
    if (!tx) return res.status(404).json({ error: "Transaction not found" });
    res.json({
      hash: tx.hash, from: tx.from, to: tx.to,
      value: ethers.utils.formatEther(tx.value),
      gasPrice: tx.gasPrice ? ethers.utils.formatUnits(tx.gasPrice, "gwei") : null,
      gasLimit: tx.gasLimit?.toString(), nonce: tx.nonce, blockNumber: tx.blockNumber,
      status: receipt ? (receipt.status === 1 ? "success" : "failed") : "pending",
      gasUsed: receipt?.gasUsed?.toString(),
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ═══════════════════════════════════════════════════════════════════════════
// TOKEN
// ═══════════════════════════════════════════════════════════════════════════

app.get("/api/totalSupply", async (req, res) => {
  try {
    const provider = getProvider();
    const token = getMeeTokenContract(provider);
    if (!token) return res.status(400).json({ error: "TOKEN_ADDRESS not set" });
    const [supply, decimals, symbol, name] = await Promise.all([
      token.totalSupply(), token.decimals().catch(() => 18),
      token.symbol().catch(() => "MEE"), token.name().catch(() => "MeeToken"),
    ]);
    res.json({ name, symbol, supply: ethers.utils.formatUnits(supply, decimals), raw: supply.toString(), decimals, address: process.env.TOKEN_ADDRESS });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get("/api/balance/:address", async (req, res) => {
  try {
    const provider = getProvider();
    const [bal, txCount] = await Promise.all([
      provider.getBalance(req.params.address),
      provider.getTransactionCount(req.params.address).catch(() => null),
    ]);
    let meeBalance = null;
    const token = getMeeTokenContract(provider);
    if (token) {
      const mb = await token.balanceOf(req.params.address).catch(() => null);
      if (mb) meeBalance = ethers.utils.formatUnits(mb, 18);
    }
    res.json({ address: req.params.address, balance: ethers.utils.formatEther(bal), balanceWei: bal.toString(), txCount, meeBalance });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ═══════════════════════════════════════════════════════════════════════════
// 🎮 GAME REWARD API
// ═══════════════════════════════════════════════════════════════════════════

// ── ข้อมูล reward pool ────────────────────────────────────────────────────
app.get("/api/game/pool", async (req, res) => {
  try {
    const provider = getProvider();
    const contract = getGameRewardContract(provider);
    if (!contract) return res.json({ configured: false, message: "GAME_REWARD_ADDRESS ยังไม่ได้ตั้งค่า" });

    const [pool, daily, coin, stage, chest, maxDaily] = await Promise.all([
      contract.poolBalance(),
      contract.dailyClaimAmount(),
      contract.coinReward(),
      contract.stageReward(),
      contract.chestReward(),
      contract.maxDailyEarn(),
    ]);
    res.json({
      configured: true,
      address: process.env.GAME_REWARD_ADDRESS,
      poolBalance: ethers.utils.formatUnits(pool, 18),
      rewards: {
        dailyClaim: ethers.utils.formatUnits(daily, 18),
        perCoin: ethers.utils.formatUnits(coin, 18),
        stageClear: ethers.utils.formatUnits(stage, 18),
        chestOpen: ethers.utils.formatUnits(chest, 18),
        maxPerDay: ethers.utils.formatUnits(maxDaily, 18),
      },
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── สถิติผู้เล่น ──────────────────────────────────────────────────────────
app.get("/api/game/player/:address", async (req, res) => {
  try {
    const provider = getProvider();
    const contract = getGameRewardContract(provider);
    if (!contract) return res.json({ configured: false });

    const stats = await contract.playerStats(req.params.address);
    const [canClaimRes] = await Promise.all([contract.canClaim(req.params.address)]);

    res.json({
      address: req.params.address,
      totalEarned: ethers.utils.formatUnits(stats._totalEarned, 18),
      activityScore: stats._activityScore.toNumber(),
      dailyEarned: ethers.utils.formatUnits(stats._dailyEarned, 18),
      lastClaim: stats._lastClaim.toNumber(),
      canClaim: canClaimRes.ok,
      claimCooldownSecs: canClaimRes.remainingSecs.toNumber(),
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Daily Claim (ผู้เล่นกด claim เอง — server sign) ─────────────────────
app.post("/api/game/claim", async (req, res) => {
  const { address } = req.body;
  if (!address || !ethers.utils.isAddress(address)) {
    return res.status(400).json({ error: "Invalid address" });
  }
  if (!checkRateLimit(address, 5)) {
    return res.status(429).json({ error: "Rate limit exceeded" });
  }
  try {
    const provider = getProvider();
    const contract = getGameRewardContract(provider);
    if (!contract) return res.status(503).json({ error: "GameReward contract not configured" });

    // เช็ค cooldown ก่อน
    const { ok, remainingSecs } = await contract.canClaim(address);
    if (!ok) {
      const hours = Math.floor(remainingSecs.toNumber() / 3600);
      const mins  = Math.floor((remainingSecs.toNumber() % 3600) / 60);
      return res.status(400).json({ error: `Cooldown: อีก ${hours}h ${mins}m`, remainingSecs: remainingSecs.toNumber() });
    }

    // Server mint ให้ผ่าน owner wallet
    const wallet = getWallet();
    const contractSigned = getGameRewardContract(wallet);
    // rewardCustom แทน dailyClaim เพื่อให้ server ควบคุม
    const amount = await contractSigned.dailyClaimAmount();
    const tx = await contractSigned.rewardCustom(address, amount, "daily_claim", { gasLimit: 150000 });
    await tx.wait();

    res.json({ success: true, tx: tx.hash, amount: ethers.utils.formatUnits(amount, 18), symbol: "MEE" });
  } catch (err) {
    console.error("[claim]", err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── Game Activity → Reward (เรียกจาก game.js หลังเกมจบ) ─────────────────
app.post("/api/game/reward", async (req, res) => {
  const { address, eventType, value } = req.body;
  if (!address || !ethers.utils.isAddress(address)) {
    return res.status(400).json({ error: "Invalid address" });
  }
  if (!checkRateLimit(address, 60)) {
    return res.status(429).json({ error: "Rate limit exceeded" });
  }

  const ALLOWED = ["coin_collected", "stage_clear", "treasure_chest", "game_over_score"];
  if (!ALLOWED.includes(eventType)) {
    return res.status(400).json({ error: "Unknown event type" });
  }

  try {
    const wallet   = getWallet();
    const contract = getGameRewardContract(wallet);
    if (!contract) return res.status(503).json({ error: "GameReward contract not configured" });

    let tx;
    switch (eventType) {
      case "coin_collected":
        tx = await contract.rewardCoin(address, Math.min(parseInt(value) || 1, 50), { gasLimit: 200000 });
        break;
      case "stage_clear":
        tx = await contract.rewardStageClear(address, { gasLimit: 150000 });
        break;
      case "treasure_chest":
        tx = await contract.rewardChest(address, { gasLimit: 150000 });
        break;
      case "game_over_score": {
        const score = Math.min(parseInt(value) || 0, 9999);
        const bonus = Math.floor(score / 100); // 1 MEE ต่อทุก 100 คะแนน
        if (bonus === 0) return res.json({ success: true, skipped: true, reason: "Score too low" });
        const amt = ethers.utils.parseUnits(String(bonus), 18);
        tx = await contract.rewardCustom(address, amt, "score_bonus", { gasLimit: 150000 });
        break;
      }
    }
    await tx.wait();
    res.json({ success: true, tx: tx.hash, event: eventType });
  } catch (err) {
    console.error("[reward]", err.message);
    // ไม่ crash — บอก client ว่า reward pending
    res.status(500).json({ error: err.message, pending: true });
  }
});

// ── RPC proxy (game.js เรียก /rpc) ────────────────────────────────────────
app.post("/rpc", async (req, res) => {
  const { method, params, id } = req.body;
  // MEE custom methods → route ไป reward system
  const MEE_METHODS = ["mee_mint", "mee_transfer", "mee_stake", "mee_unstake", "mee_balanceOf"];
  if (MEE_METHODS.includes(method)) {
    const address = params?.[0];
    if (!address || address === "demo-player") {
      return res.json({ jsonrpc: "2.0", id, result: { status: "demo", balance: 0 } });
    }
    if (!ethers.utils.isAddress(address)) {
      return res.json({ jsonrpc: "2.0", id, result: { status: "invalid_address" } });
    }
    if (method === "mee_balanceOf") {
      try {
        const provider = getProvider();
        const token = getMeeTokenContract(provider);
        const bal = token ? await token.balanceOf(address) : ethers.BigNumber.from(0);
        return res.json({ jsonrpc: "2.0", id, result: { balance: parseFloat(ethers.utils.formatUnits(bal, 18)) } });
      } catch (e) {
        return res.json({ jsonrpc: "2.0", id, result: { balance: 0, error: e.message } });
      }
    }
    // อื่นๆ → pending (จะ reward จริงผ่าน /api/game/reward หลังเกมจบ)
    return res.json({ jsonrpc: "2.0", id, result: { status: "queued", method } });
  }

  // Forward ไป node จริง
  try {
    const r = await fetch(RPC_URL, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body),
    });
    const data = await r.json();
    res.json(data);
  } catch (err) {
    res.status(502).json({ jsonrpc: "2.0", id, error: { code: -32603, message: err.message } });
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// SSL & START
// ═══════════════════════════════════════════════════════════════════════════

function fixPem(pem) { return pem.replace(/\\n/g, "\n").trim(); }

app.listen(port, "0.0.0.0", () => {
  console.log(`✅ MeeChain Dashboard (HTTP) → http://0.0.0.0:${port}`);
  console.log(`   WebSocket Chat  : ws://0.0.0.0:${port}/ws`);
  console.log(`   WebSocket RPC   : ws://0.0.0.0:${port}/ws/rpc`);
  console.log(`   GameReward: ${process.env.GAME_REWARD_ADDRESS || "⚠ ยังไม่ตั้งค่า"}`);
  console.log(`   MeeToken:   ${process.env.TOKEN_ADDRESS || "⚠ ยังไม่ตั้งค่า"}`);
});

if (process.env.SSL_FULLCHAIN && process.env.SSL_PRIVKEY) {
  try {
    https.createServer({
      cert: readFileSync("/home/runner/workspace/certs/fullchain.pem"),
      key: readFileSync("/home/runner/workspace/certs/privkey.pem")
    }, app)
      .listen(httpsPort, "0.0.0.0", () => console.log(`✅ HTTPS → port ${httpsPort}`));
  } catch (err) {
    console.warn(`⚠ HTTPS failed: ${err.message}`);
  }
}
