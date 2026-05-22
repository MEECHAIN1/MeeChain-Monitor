import express from "express";
import https from "https";
import http from "http";
import { ethers } from "ethers";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = process.env.PORT || 3000;
const httpsPort = process.env.HTTPS_PORT || 3443;
const RPC_URL = process.env.MEECHAINRPCURL || "http://63.141.252.124:5005";
const CHAIN_ID = 13390;

app.use(express.json());
app.use(express.static(path.join(__dirname, "dashboard")));

function getProvider() {
  return new ethers.providers.StaticJsonRpcProvider(
    { url: RPC_URL, timeout: 15000 },
    { chainId: CHAIN_ID, name: "meechain" }
  );
}

// ─── Health ────────────────────────────────────────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    chain: "meechain",
    chainId: CHAIN_ID
  });
});

// ─── Network Stats ─────────────────────────────────────────────────────────
app.get("/api/network", async (req, res) => {
  try {
    const provider = getProvider();
    const [blockNumber, network] = await Promise.all([
      provider.getBlockNumber(),
      provider.getNetwork().catch(() => ({ chainId: CHAIN_ID, name: "meechain" }))
    ]);

    // ดึง peer count ผ่าน raw JSON-RPC
    let peerCount = null;
    try {
      const peerRes = await fetch(RPC_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", method: "net_peerCount", params: [], id: 1 })
      });
      const peerJson = await peerRes.json();
      peerCount = peerJson.result ? parseInt(peerJson.result, 16) : null;
    } catch (_) {}

    // ดึง gas price
    let gasPrice = null;
    try {
      const gp = await provider.getGasPrice();
      gasPrice = ethers.utils.formatUnits(gp, "gwei");
    } catch (_) {}

    res.json({
      blockNumber,
      chainId: network.chainId,
      chainName: "meechain",
      peerCount,
      gasPrice,
      rpc: RPC_URL,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Latest Blocks ─────────────────────────────────────────────────────────
app.get("/api/blocks", async (req, res) => {
  try {
    const provider = getProvider();
    const latest = await provider.getBlockNumber();
    const count = Math.min(parseInt(req.query.count) || 10, 20);

    const blockNumbers = [];
    for (let i = 0; i < count; i++) {
      if (latest - i >= 0) blockNumbers.push(latest - i);
    }

    const blocks = await Promise.all(
      blockNumbers.map(n => provider.getBlock(n).catch(() => null))
    );

    res.json({
      latest,
      blocks: blocks.filter(Boolean).map(b => ({
        number: b.number,
        hash: b.hash,
        timestamp: b.timestamp,
        txCount: b.transactions.length,
        gasUsed: b.gasUsed?.toString() || "0",
        gasLimit: b.gasLimit?.toString() || "0",
        miner: b.miner,
        parentHash: b.parentHash
      }))
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Single Block ──────────────────────────────────────────────────────────
app.get("/api/block/:number", async (req, res) => {
  try {
    const provider = getProvider();
    const tag = req.params.number === "latest" ? "latest" : parseInt(req.params.number);
    const block = await provider.getBlockWithTransactions(tag);
    if (!block) return res.status(404).json({ error: "Block not found" });

    res.json({
      number: block.number,
      hash: block.hash,
      timestamp: block.timestamp,
      miner: block.miner,
      gasUsed: block.gasUsed?.toString(),
      gasLimit: block.gasLimit?.toString(),
      parentHash: block.parentHash,
      transactions: block.transactions.slice(0, 20).map(tx => ({
        hash: tx.hash,
        from: tx.from,
        to: tx.to,
        value: ethers.utils.formatEther(tx.value),
        gasPrice: tx.gasPrice ? ethers.utils.formatUnits(tx.gasPrice, "gwei") : null
      }))
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Token Supply ──────────────────────────────────────────────────────────
app.get("/api/totalSupply", async (req, res) => {
  try {
    const provider = getProvider();
    const contractAddress = process.env.TOKEN_ADDRESS;
    if (!contractAddress) return res.status(400).json({ error: "TOKEN_ADDRESS not set in .env" });

    const token = new ethers.Contract(
      contractAddress,
      [
        "function totalSupply() view returns (uint256)",
        "function decimals() view returns (uint8)",
        "function symbol() view returns (string)",
        "function name() view returns (string)"
      ],
      provider
    );

    const [supply, decimals, symbol, name] = await Promise.all([
      token.totalSupply(),
      token.decimals().catch(() => 18),
      token.symbol().catch(() => "TOKEN"),
      token.name().catch(() => "MeeChain Token")
    ]);

    res.json({
      name,
      symbol,
      supply: ethers.utils.formatUnits(supply, decimals),
      raw: supply.toString(),
      decimals,
      address: contractAddress
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Account Balance ───────────────────────────────────────────────────────
app.get("/api/balance/:address", async (req, res) => {
  try {
    const provider = getProvider();
    const bal = await provider.getBalance(req.params.address);
    const txCount = await provider.getTransactionCount(req.params.address).catch(() => null);
    res.json({
      address: req.params.address,
      balance: ethers.utils.formatEther(bal),
      balanceWei: bal.toString(),
      txCount
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Transaction ───────────────────────────────────────────────────────────
app.get("/api/tx/:hash", async (req, res) => {
  try {
    const provider = getProvider();
    const [tx, receipt] = await Promise.all([
      provider.getTransaction(req.params.hash),
      provider.getTransactionReceipt(req.params.hash).catch(() => null)
    ]);
    if (!tx) return res.status(404).json({ error: "Transaction not found" });

    res.json({
      hash: tx.hash,
      from: tx.from,
      to: tx.to,
      value: ethers.utils.formatEther(tx.value),
      gasPrice: tx.gasPrice ? ethers.utils.formatUnits(tx.gasPrice, "gwei") : null,
      gasLimit: tx.gasLimit?.toString(),
      nonce: tx.nonce,
      blockNumber: tx.blockNumber,
      status: receipt ? (receipt.status === 1 ? "success" : "failed") : "pending",
      gasUsed: receipt?.gasUsed?.toString()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── SSL helper ────────────────────────────────────────────────────────────
function fixPem(pem) {
  return pem.replace(/\\n/g, "\n").trim();
}

// ─── Start HTTP (always) ───────────────────────────────────────────────────
app.listen(port, "0.0.0.0", () => {
  console.log(`MeeChain Dashboard (HTTP) running on http://0.0.0.0:${port}`);
});

// ─── HTTPS (optional) ──────────────────────────────────────────────────────
if (process.env.SSL_FULLCHAIN && process.env.SSL_PRIVKEY) {
  try {
    const sslOptions = {
      cert: fixPem(process.env.SSL_FULLCHAIN),
      key: fixPem(process.env.SSL_PRIVKEY),
    };
    https.createServer(sslOptions, app).listen(httpsPort, "0.0.0.0", () => {
      console.log(`MeeChain Dashboard (HTTPS) running on port ${httpsPort}`);
    });
  } catch (err) {
    console.warn(`HTTPS failed (SSL cert error): ${err.message}`);
    console.warn("Continuing with HTTP only...");
  }
}
