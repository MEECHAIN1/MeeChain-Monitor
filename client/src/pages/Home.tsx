import { Layout } from "@/components/Layout";
import { StatsCard } from "@/components/StatsCard";
import { BlockList } from "@/components/BlockList";
import { TransactionList } from "@/components/TransactionList";
import { useNetworkStats } from "@/hooks/use-blockchain";
import { Box, Activity, Users, Cpu } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const mockChartData = [
  { name: '10:00', txs: 400 },
  { name: '11:00', txs: 300 },
  { name: '12:00', txs: 550 },
  { name: '13:00', txs: 450 },
  { name: '14:00', txs: 600 },
  { name: '15:00', txs: 750 },
  { name: '16:00', txs: 680 },
];

export default function Home() {
  const { data: stats } = useNetworkStats();

  return (
    <Layout>
      <div className="space-y-8">
        
        {/* Welcome Section */}
        <div className="flex flex-col md:flex-row justify-between items-end gap-4 mb-2">
          <div>
            <h1 className="text-3xl font-bold mb-2">MeeChain Explorer</h1>
            <p className="text-muted-foreground">
              Real-time exploration of blocks, transactions, and network activity.
            </p>
          </div>
          <div className="text-sm font-mono bg-card border px-3 py-1 rounded-md text-muted-foreground">
            Mainnet Beta v1.0.4
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard 
            title="Block Height"
            value={stats?.currentHeight.toLocaleString() || "..."}
            subValue="Latest block"
            icon={<Box className="w-6 h-6" />}
            trend="up"
          />
          <StatsCard 
            title="Total Transactions"
            value={stats?.totalTransactions.toLocaleString() || "..."}
            subValue="Lifetime count"
            icon={<Activity className="w-6 h-6" />}
            trend="up"
          />
          <StatsCard 
            title="Active Peers"
            value={stats?.activePeers || "..."}
            subValue="Global nodes"
            icon={<Users className="w-6 h-6" />}
            trend="neutral"
          />
          <StatsCard 
            title="Network Hashrate"
            value={stats?.currentHashrate || "..."}
            subValue="Mining power"
            icon={<Cpu className="w-6 h-6" />}
            trend="up"
          />
        </div>

        {/* Content Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Latest Blocks */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Box className="w-5 h-5 text-primary" />
                Latest Blocks
              </h2>
            </div>
            <BlockList />
          </section>

          {/* Latest Transactions */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Activity className="w-5 h-5 text-green-600" />
                Latest Transactions
              </h2>
            </div>
            <TransactionList />
          </section>
        </div>

        {/* Chart Section */}
        <section className="bg-card border rounded-2xl p-6 shadow-sm">
          <h2 className="text-xl font-bold mb-6">Transaction History (24h)</h2>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={mockChartData}>
                <defs>
                  <linearGradient id="colorTxs" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} 
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    borderRadius: '8px', 
                    border: '1px solid hsl(var(--border))',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)' 
                  }}
                  itemStyle={{ color: 'hsl(var(--foreground))' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="txs" 
                  stroke="hsl(var(--primary))" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorTxs)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

      </div>
    </Layout>
  );
}
