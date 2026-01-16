import { Layout } from "@/components/Layout";
import { useTransaction } from "@/hooks/use-blockchain";
import { useRoute, Link } from "wouter";
import { ArrowRightLeft, ChevronLeft, CheckCircle2, Clock, Box } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

export default function TxDetail() {
  const [, params] = useRoute("/tx/:hash");
  const hash = params?.hash || "";
  const { data: tx, isLoading } = useTransaction(hash);

  if (isLoading) return (
    <Layout>
      <div className="max-w-4xl mx-auto py-12 text-center">
        <div className="w-16 h-16 border-4 border-primary/30 border-t-primary rounded-full animate-spin mx-auto mb-4" />
        <p className="text-muted-foreground">Loading transaction data...</p>
      </div>
    </Layout>
  );

  if (!tx) return (
    <Layout>
      <div className="max-w-4xl mx-auto py-12 text-center">
        <h2 className="text-2xl font-bold mb-2">Transaction Not Found</h2>
        <p className="text-muted-foreground mb-6">The transaction you are looking for does not exist.</p>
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
      <div className="max-w-4xl mx-auto">
        <Link href="/">
          <button className="flex items-center gap-1 text-muted-foreground hover:text-primary mb-6 transition-colors">
            <ChevronLeft className="w-4 h-4" /> Back to Dashboard
          </button>
        </Link>

        <div className="bg-card border rounded-2xl shadow-sm overflow-hidden">
          <div className="bg-muted/30 px-6 py-6 border-b">
            <h1 className="text-2xl font-bold flex items-center gap-3 mb-2">
              Transaction Details
            </h1>
            <div className="font-mono text-sm text-muted-foreground break-all bg-background border px-3 py-2 rounded-lg inline-block">
              {tx.hash}
            </div>
          </div>

          <div className="p-6 space-y-8">
            {/* Status Section */}
            <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-primary/5 p-4 rounded-xl border border-primary/10">
              <div className="flex items-center gap-3">
                <div className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center",
                  tx.status === 'success' ? "bg-green-500/10 text-green-600" : "bg-yellow-500/10 text-yellow-600"
                )}>
                  {tx.status === 'success' ? <CheckCircle2 className="w-6 h-6" /> : <Clock className="w-6 h-6" />}
                </div>
                <div>
                  <div className="font-bold text-lg capitalize">{tx.status}</div>
                  <div className="text-sm text-muted-foreground">
                    Included in Block <Link href={`/block/${tx.blockHeight}`}><span className="text-primary hover:underline cursor-pointer">#{tx.blockHeight}</span></Link>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Timestamp</div>
                <div className="font-medium">{format(new Date(tx.timestamp), "PPpp")}</div>
              </div>
            </div>

            {/* Transfer Section */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
              <div className="space-y-2">
                <h3 className="text-sm font-medium text-muted-foreground">From</h3>
                <div className="font-mono text-sm break-all p-3 bg-muted/30 rounded-lg border">
                  {tx.from}
                </div>
              </div>

              <div className="flex flex-col items-center justify-center text-muted-foreground">
                <div className="w-full h-[1px] bg-border relative">
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-card px-2">
                    <ArrowRightLeft className="w-5 h-5" />
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-right md:text-left">
                <h3 className="text-sm font-medium text-muted-foreground md:text-right">To</h3>
                <div className="font-mono text-sm break-all p-3 bg-muted/30 rounded-lg border">
                  {tx.to}
                </div>
              </div>
            </div>

            {/* Amount Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-1">Value</h3>
                <div className="text-2xl font-bold">{tx.amount} <span className="text-primary text-lg">MEE</span></div>
              </div>
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-1">Transaction Fee</h3>
                <div className="text-lg font-medium">{tx.fee} <span className="text-muted-foreground text-sm">MEE</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
