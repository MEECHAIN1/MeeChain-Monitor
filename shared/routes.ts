import { z } from 'zod';
import { insertBlockSchema, insertTransactionSchema, blocks, transactions, peers } from './schema';

export const errorSchemas = {
  notFound: z.object({ message: z.string() }),
  internal: z.object({ message: z.string() }),
};

export const api = {
  stats: {
    get: {
      method: 'GET' as const,
      path: '/api/stats',
      responses: {
        200: z.object({
          currentHeight: z.number(),
          totalTransactions: z.number(),
          activePeers: z.number(),
          currentHashrate: z.string(),
          circulatingSupply: z.string(),
        }),
      },
    },
  },
  blocks: {
    list: {
      method: 'GET' as const,
      path: '/api/blocks',
      input: z.object({
        limit: z.coerce.number().optional().default(10),
        cursor: z.coerce.number().optional(), // use height as cursor
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof blocks.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/blocks/:heightOrHash',
      responses: {
        200: z.custom<typeof blocks.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
  },
  transactions: {
    list: {
      method: 'GET' as const,
      path: '/api/transactions',
      input: z.object({
        limit: z.coerce.number().optional().default(10),
        blockHeight: z.coerce.number().optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof transactions.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/transactions/:hash',
      responses: {
        200: z.custom<typeof transactions.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
  },
  peers: {
    list: {
      method: 'GET' as const,
      path: '/api/peers',
      responses: {
        200: z.array(z.custom<typeof peers.$inferSelect>()),
      },
    },
  },
  search: {
    query: {
      method: 'GET' as const,
      path: '/api/search',
      input: z.object({
        q: z.string(),
      }),
      responses: {
        200: z.object({
          type: z.enum(['block', 'transaction', 'address', 'none']),
          data: z.any(),
        }),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
