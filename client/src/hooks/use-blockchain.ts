import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";

// Poll every 3 seconds for real-time feel
const POLLING_INTERVAL = 3000;

export function useNetworkStats() {
  return useQuery({
    queryKey: [api.stats.get.path],
    queryFn: async () => {
      const res = await fetch(api.stats.get.path);
      if (!res.ok) throw new Error("Failed to fetch stats");
      return api.stats.get.responses[200].parse(await res.json());
    },
    refetchInterval: POLLING_INTERVAL,
  });
}

export function useBlocks(limit = 10) {
  return useQuery({
    queryKey: [api.blocks.list.path, limit],
    queryFn: async () => {
      const url = buildUrl(api.blocks.list.path) + `?limit=${limit}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch blocks");
      return api.blocks.list.responses[200].parse(await res.json());
    },
    refetchInterval: POLLING_INTERVAL,
  });
}

export function useBlock(heightOrHash: string) {
  return useQuery({
    queryKey: [api.blocks.get.path, heightOrHash],
    queryFn: async () => {
      const url = buildUrl(api.blocks.get.path, { heightOrHash });
      const res = await fetch(url);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch block");
      return api.blocks.get.responses[200].parse(await res.json());
    },
    enabled: !!heightOrHash,
  });
}

export function useTransactions(limit = 10) {
  return useQuery({
    queryKey: [api.transactions.list.path, limit],
    queryFn: async () => {
      const url = buildUrl(api.transactions.list.path) + `?limit=${limit}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch transactions");
      return api.transactions.list.responses[200].parse(await res.json());
    },
    refetchInterval: POLLING_INTERVAL,
  });
}

export function useTransaction(hash: string) {
  return useQuery({
    queryKey: [api.transactions.get.path, hash],
    queryFn: async () => {
      const url = buildUrl(api.transactions.get.path, { hash });
      const res = await fetch(url);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch transaction");
      return api.transactions.get.responses[200].parse(await res.json());
    },
    enabled: !!hash,
  });
}

export function usePeers() {
  return useQuery({
    queryKey: [api.peers.list.path],
    queryFn: async () => {
      const res = await fetch(api.peers.list.path);
      if (!res.ok) throw new Error("Failed to fetch peers");
      return api.peers.list.responses[200].parse(await res.json());
    },
    refetchInterval: 10000, // Peers change less frequently
  });
}

export function useSearch(query: string) {
  return useQuery({
    queryKey: [api.search.query.path, query],
    queryFn: async () => {
      const url = buildUrl(api.search.query.path) + `?q=${encodeURIComponent(query)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Search failed");
      return api.search.query.responses[200].parse(await res.json());
    },
    enabled: !!query && query.length > 2,
    retry: false,
  });
}
