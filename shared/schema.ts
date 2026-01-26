import { pgTable, text, serial, integer, boolean, timestamp, jsonb, bigint } from "drizzle-orm/pg-core";

export * from "./models/auth";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===

export const blocks = pgTable("blocks", {
  id: serial("id").primaryKey(),
  height: integer("height").notNull().unique(),
  hash: text("hash").notNull().unique(),
  prevHash: text("prev_hash").notNull(),
  miner: text("miner").notNull(),
  timestamp: timestamp("timestamp").notNull(),
  txCount: integer("tx_count").notNull(),
  size: integer("size").notNull(), // in bytes
  reward: text("reward").notNull(), // string for precision or formatted
});

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  hash: text("hash").notNull().unique(),
  blockHeight: integer("block_height").references(() => blocks.height),
  from: text("from_addr").notNull(),
  to: text("to_addr").notNull(),
  amount: text("amount").notNull(),
  fee: text("fee").notNull(),
  timestamp: timestamp("timestamp").notNull(),
  status: text("status").notNull(), // 'success', 'pending', 'failed'
});

export const peers = pgTable("peers", {
  id: serial("id").primaryKey(),
  ip: text("ip").notNull(),
  version: text("version").notNull(),
  location: text("location").notNull(),
  latency: integer("latency").notNull(),
  lastSeen: timestamp("last_seen").notNull(),
});

// === SCHEMAS ===

export const insertBlockSchema = createInsertSchema(blocks).omit({ id: true });
export const insertTransactionSchema = createInsertSchema(transactions).omit({ id: true });
export const insertPeerSchema = createInsertSchema(peers).omit({ id: true });

// === TYPES ===

export type Block = typeof blocks.$inferSelect;
export type InsertBlock = z.infer<typeof insertBlockSchema>;

export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;

export type Peer = typeof peers.$inferSelect;
export type InsertPeer = z.infer<typeof insertPeerSchema>;

// === API CONTRACT TYPES ===

export type NetworkStats = {
  currentHeight: number;
  totalTransactions: number;
  activePeers: number;
  currentHashrate: string; // e.g., "1.2 MH/s"
  circulatingSupply: string;
};

export type SearchResult = {
  type: 'block' | 'transaction' | 'address' | null;
  data: Block | Transaction | Transaction[] | null;
};
