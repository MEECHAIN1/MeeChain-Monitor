import { useTransactions } from "@/hooks/use-blockchain";
import { Link } from "wouter";
import { formatDistanceToNow } from "date-fns";
import { ArrowRightLeft, ChevronRight, FileText } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export function TransactionList() {
  const { data: txs, isLoading } = useTransactions(6);

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-20 bg-muted/50 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  if (!txs?.length) return <div className="text-center p-8 text-muted-foreground">No transactions yet</div>;

  return (
    <div className="space-y-3">
      <AnimatePresence initial={false}>
        {txs.map((tx) => (
          <motion.div
            key={tx.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Link href={`/tx/${tx.hash}`}>
              <div className="group bg-card hover:bg-muted/30 border border-border/50 hover:border-primary/20 rounded-xl p-4 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-green-500/10 text-green-600 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-mono text-sm font-medium text-primary truncate">
                        {tx.hash.substring(0, 16)}...
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                        <span className="truncate max-w-[80px]">{tx.from.substring(0, 6)}...</span>
                        <ArrowRightLeft className="w-3 h-3 shrink-0" />
                        <span className="truncate max-w-[80px]">{tx.to.substring(0, 6)}...</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex flex-col items-end shrink-0">
                    <span className="text-sm font-bold text-foreground">
                      {tx.amount} MEE
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(tx.timestamp))} ago
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </AnimatePresence>
      <Link href="/txs">
        <button className="w-full py-3 mt-2 text-sm font-medium text-muted-foreground hover:text-primary transition-colors flex items-center justify-center gap-1 group">
          View all transactions
          <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </Link>
    </div>
  );
}
