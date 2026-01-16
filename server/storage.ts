import { db } from "./db";
import {
  blocks, transactions, peers,
  type Block, type InsertBlock,
  type Transaction, type InsertTransaction,
  type Peer, type InsertPeer
} from "@shared/schema";
import { eq, desc, sql } from "drizzle-orm";

export interface IStorage {
  // Blocks
  getBlocks(limit: number, cursor?: number): Promise<Block[]>;
  getBlockByHeight(height: number): Promise<Block | undefined>;
  getBlockByHash(hash: string): Promise<Block | undefined>;
  createBlock(block: InsertBlock): Promise<Block>;
  getLatestBlock(): Promise<Block | undefined>;

  // Transactions
  getTransactions(limit: number, blockHeight?: number): Promise<Transaction[]>;
  getTransaction(hash: string): Promise<Transaction | undefined>;
  createTransaction(tx: InsertTransaction): Promise<Transaction>;
  countTransactions(): Promise<number>;

  // Peers
  getPeers(): Promise<Peer[]>;
  createPeer(peer: InsertPeer): Promise<Peer>;
  
  // Search
  searchBlock(query: string): Promise<Block | undefined>;
  searchTransaction(query: string): Promise<Transaction | undefined>;
}

export class DatabaseStorage implements IStorage {
  async getBlocks(limit: number, cursor?: number): Promise<Block[]> {
    if (cursor) {
      return await db.select().from(blocks)
        .where(sql`${blocks.height} < ${cursor}`)
        .orderBy(desc(blocks.height))
        .limit(limit);
    }
    return await db.select().from(blocks).orderBy(desc(blocks.height)).limit(limit);
  }

  async getBlockByHeight(height: number): Promise<Block | undefined> {
    const [block] = await db.select().from(blocks).where(eq(blocks.height, height));
    return block;
  }

  async getBlockByHash(hash: string): Promise<Block | undefined> {
    const [block] = await db.select().from(blocks).where(eq(blocks.hash, hash));
    return block;
  }

  async createBlock(insertBlock: InsertBlock): Promise<Block> {
    const [block] = await db.insert(blocks).values(insertBlock).returning();
    return block;
  }

  async getLatestBlock(): Promise<Block | undefined> {
    const [block] = await db.select().from(blocks).orderBy(desc(blocks.height)).limit(1);
    return block;
  }

  async getTransactions(limit: number, blockHeight?: number): Promise<Transaction[]> {
    if (blockHeight) {
      return await db.select().from(transactions)
        .where(eq(transactions.blockHeight, blockHeight))
        .orderBy(desc(transactions.timestamp))
        .limit(limit);
    }
    return await db.select().from(transactions)
      .orderBy(desc(transactions.timestamp))
      .limit(limit);
  }

  async getTransaction(hash: string): Promise<Transaction | undefined> {
    const [tx] = await db.select().from(transactions).where(eq(transactions.hash, hash));
    return tx;
  }

  async createTransaction(tx: InsertTransaction): Promise<Transaction> {
    const [newTx] = await db.insert(transactions).values(tx).returning();
    return newTx;
  }

  async countTransactions(): Promise<number> {
    const [result] = await db.select({ count: sql<number>`count(*)` }).from(transactions);
    return Number(result.count);
  }

  async getPeers(): Promise<Peer[]> {
    return await db.select().from(peers).orderBy(desc(peers.lastSeen)).limit(50);
  }

  async createPeer(peer: InsertPeer): Promise<Peer> {
    const [newPeer] = await db.insert(peers).values(peer).returning();
    return newPeer;
  }

  async searchBlock(query: string): Promise<Block | undefined> {
    // Try height
    const height = parseInt(query);
    if (!isNaN(height)) {
      const byHeight = await this.getBlockByHeight(height);
      if (byHeight) return byHeight;
    }
    // Try hash
    return await this.getBlockByHash(query);
  }

  async searchTransaction(query: string): Promise<Transaction | undefined> {
    return await this.getTransaction(query);
  }
}

export const storage = new DatabaseStorage();
