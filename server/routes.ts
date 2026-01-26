import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import crypto from "crypto";
import { setupAuth, registerAuthRoutes } from "./replit_integrations/auth";

// === SIMULATION HELPERS ===

function generateHash() {
  return "0x" + crypto.randomBytes(32).toString("hex");
}

function generateAddress() {
  return "mee" + crypto.randomBytes(20).toString("hex");
}

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Start with a genesis-like state if empty
let isSimulationRunning = false;

async function startSimulation() {
  if (isSimulationRunning) return;
  isSimulationRunning = true;

  console.log("Starting MeeChain simulation...");

  // Check if we need genesis block
  const latest = await storage.getLatestBlock();
  let currentHeight = latest ? latest.height : 0;
  
  if (!latest) {
    await storage.createBlock({
      height: 0,
      hash: generateHash(),
      prevHash: "0x0000000000000000000000000000000000000000000000000000000000000000",
      miner: "Genesis",
      timestamp: new Date(),
      txCount: 0,
      size: 120,
      reward: "50.0 MEE",
    });
    console.log("Genesis block created.");
  }

  // Create some initial peers if none
  const peers = await storage.getPeers();
  if (peers.length === 0) {
    for (let i = 0; i < 5; i++) {
      await storage.createPeer({
        ip: `${randomInt(1, 255)}.${randomInt(1, 255)}.${randomInt(1, 255)}.${randomInt(1, 255)}`,
        version: "v1.0.2",
        location: ["US", "DE", "SG", "JP", "BR"][i],
        latency: randomInt(20, 150),
        lastSeen: new Date(),
      });
    }
  }

  // Simulation Loop
  setInterval(async () => {
    try {
      // 1. Create a new Block
      currentHeight++;
      const prevBlock = await storage.getLatestBlock(); 
      const prevHash = prevBlock?.hash || generateHash();
      
      const txCount = randomInt(1, 15);
      const newBlock = await storage.createBlock({
        height: currentHeight,
        hash: generateHash(),
        prevHash: prevHash,
        miner: generateAddress(),
        timestamp: new Date(),
        txCount: txCount,
        size: randomInt(500, 2000),
        reward: "5.0 MEE",
      });

      // 2. Create Transactions for this block
      for (let i = 0; i < txCount; i++) {
        await storage.createTransaction({
          hash: generateHash(),
          blockHeight: currentHeight,
          from: generateAddress(),
          to: generateAddress(),
          amount: (Math.random() * 1000).toFixed(4) + " MEE",
          fee: (Math.random() * 0.01).toFixed(6) + " MEE",
          timestamp: new Date(),
          status: "success",
        });
      }

      // 3. Update random peer latency
      // (Simplified: Just adding a new peer occasionally to show activity)
      if (Math.random() > 0.8) {
         await storage.createPeer({
          ip: `${randomInt(1, 255)}.${randomInt(1, 255)}.${randomInt(1, 255)}.${randomInt(1, 255)}`,
          version: "v1.0.3",
          location: ["US", "DE", "SG", "JP", "BR", "CN", "UK"][randomInt(0, 6)],
          latency: randomInt(20, 150),
          lastSeen: new Date(),
        });
      }

    } catch (e) {
      console.error("Simulation error:", e);
    }
  }, 5000); // New block every 5 seconds
}


export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // Setup Replit Auth
  await setupAuth(app);
  registerAuthRoutes(app);

  // Start the background simulation
  startSimulation();

  // === API ROUTES ===

  // Stats
  app.get(api.stats.get.path, async (req, res) => {
    const latestBlock = await storage.getLatestBlock();
    const totalTxs = await storage.countTransactions();
    const peers = await storage.getPeers();
    
    res.json({
      currentHeight: latestBlock?.height || 0,
      totalTransactions: totalTxs,
      activePeers: peers.length,
      currentHashrate: (350 + Math.random() * 20).toFixed(2) + " MH/s", // Fake fluctuation
      circulatingSupply: "12,450,000 MEE",
    });
  });

  // Blocks
  app.get(api.blocks.list.path, async (req, res) => {
    const limit = Number(req.query.limit) || 10;
    const cursor = req.query.cursor ? Number(req.query.cursor) : undefined;
    const blocks = await storage.getBlocks(limit, cursor);
    res.json(blocks);
  });

  app.get(api.blocks.get.path, async (req, res) => {
    const query = req.params.heightOrHash;
    let block;
    if (query.startsWith("0x")) {
      block = await storage.getBlockByHash(query);
    } else {
      block = await storage.getBlockByHeight(Number(query));
    }

    if (!block) return res.status(404).json({ message: "Block not found" });
    res.json(block);
  });

  // Transactions
  app.get(api.transactions.list.path, async (req, res) => {
    const limit = Number(req.query.limit) || 10;
    const blockHeight = req.query.blockHeight ? Number(req.query.blockHeight) : undefined;
    const txs = await storage.getTransactions(limit, blockHeight);
    res.json(txs);
  });

  app.get(api.transactions.get.path, async (req, res) => {
    const tx = await storage.getTransaction(req.params.hash);
    if (!tx) return res.status(404).json({ message: "Transaction not found" });
    res.json(tx);
  });

  // Peers
  app.get(api.peers.list.path, async (req, res) => {
    const peers = await storage.getPeers();
    res.json(peers);
  });

  // Search
  app.get(api.search.query.path, async (req, res) => {
    const q = req.query.q as string;
    
    const block = await storage.searchBlock(q);
    if (block) {
      return res.json({ type: 'block', data: block });
    }

    const tx = await storage.searchTransaction(q);
    if (tx) {
      return res.json({ type: 'transaction', data: tx });
    }

    // Could add address search logic here if we indexed addresses
    return res.json({ type: 'none', data: null });
  });

  return httpServer;
}
