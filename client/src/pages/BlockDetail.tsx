import { Layout } from "@/components/Layout";
import { useBlock, useTransactions } from "@/hooks/use-blockchain";
import { useRoute } from "wouter";
import { Box, ChevronLeft, Calendar, Database, Hash, User, Zap } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";

export default function BlockDetail() {
  const [, params] = useRoute("/block/:height");
  const height = params?.height || "0";
  const { data: block, isLoading } = useBlock(height);

  if (isLoading) return (
    <Layout>
      <div className="max-w-4xl mx-auto py-12 text-center">
        <div className="w-16 h-16 border-4 border-primary/30 border-t-primary rounded-full animate-spin mx-auto mb-4" />
        <p className="text-muted-foreground">Loading block data...</p>
      </div>
    </Layout>
  );

  if (!block) return (
    <Layout>
      <div className="max-w-4xl mx-auto py-12 text-center">
        <h2 className="text-2xl font-bold mb-2">Block Not Found</h2>
        <p className="text-muted-foreground mb-6">The block you are looking for does not exist.</p>
        <Link href="/">
          <button className="px-6 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors">
            Return Home
          </button>
        </Link>
      </div>
    </Layout>
  );

  return (
    <Layout>
      <div className="max-w-5xl mx-auto">
        <Link href="/">
          <button className="flex items-center gap-1 text-muted-foreground hover:text-primary mb-6 transition-colors">
            <ChevronLeft className="w-4 h-4" /> Back to Dashboard
          </button>
        </Link>

        <div className="bg-card border rounded-2xl shadow-sm overflow-hidden mb-8">
          <div className="bg-muted/30 px-6 py-4 border-b flex items-center justify-between">
            <h1 className="text-2xl font-bold flex items-center gap-3">
              <Box className="w-6 h-6 text-primary" />
              Block #{block.height}
            </h1>
            <span className="bg-green-500/10 text-green-600 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              Confirmed
            </span>
          </div>
          
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-12">
            <DetailRow 
              icon={<Hash className="w-4 h-4" />}
              label="Block Hash" 
              value={block.hash} 
              isMono 
              copyable
            />
            <DetailRow 
              icon={<Calendar className="w-4 h-4" />}
              label="Timestamp" 
              value={format(new Date(block.timestamp), "PPpp")} 
            />
            <DetailRow 
              icon={<User className="w-4 h-4" />}
              label="Miner" 
              value={block.miner} 
              isMono 
              link={`/address/${block.miner}`}
            />
            <DetailRow 
              icon={<Zap className="w-4 h-4" />}
              label="Transactions" 
              value={`${block.txCount} transactions`} 
            />
            <DetailRow 
              icon={<Database className="w-4 h-4" />}
              label="Size" 
              value={`${(block.size / 1024).toFixed(2)} KB`} 
            />
            <DetailRow 
              icon={<Box className="w-4 h-4" />}
              label="Parent Hash" 
              value={block.prevHash} 
              isMono 
              link={`/block/${parseInt(height) - 1}`}
            />
          </div>
          
          <div className="px-6 py-4 bg-muted/20 border-t flex justify-between items-center">
            <span className="text-sm font-medium text-muted-foreground">Block Reward</span>
            <span className="text-lg font-bold text-primary">{block.reward} MEE</span>
          </div>
        </div>

        {/* Transactions in Block */}
        <h2 className="text-xl font-bold mb-4">Transactions</h2>
        <div className="bg-card border rounded-2xl overflow-hidden shadow-sm">
          <div className="p-8 text-center text-muted-foreground">
             <p>This would list the specific transactions for this block.</p>
             <p className="text-sm mt-2">(Filtered list implementation pending backend support)</p>
          </div>
        </div>
      </div>
    </Layout>
  );
}

function DetailRow({ 
  icon, 
  label, 
  value, 
  isMono, 
  copyable, 
  link 
}: { 
  icon: React.ReactNode, 
  label: string, 
  value: string, 
  isMono?: boolean, 
  copyable?: boolean,
  link?: string 
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        {icon}
        {label}
      </div>
      <div className={`font-medium break-all ${isMono ? 'font-mono text-sm' : 'text-base'}`}>
        {link ? (
          <Link href={link}>
            <span className="text-primary hover:underline cursor-pointer">{value}</span>
          </Link>
        ) : (
          value
        )}
      </div>
    </div>
  );
}
