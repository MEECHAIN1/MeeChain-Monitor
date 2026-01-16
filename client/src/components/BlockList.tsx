import { useBlocks } from "@/hooks/use-blockchain";
import { Link } from "wouter";
import { formatDistanceToNow } from "date-fns";
import { Box, ChevronRight, Clock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export function BlockList() {
  const { data: blocks, isLoading } = useBlocks(6);

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-20 bg-muted/50 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  if (!blocks?.length) return <div className="text-center p-8 text-muted-foreground">No blocks yet</div>;

  return (
    <div className="space-y-3">
      <AnimatePresence initial={false}>
        {blocks.map((block) => (
          <motion.div
            key={block.id}
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.3 }}
          >
            <Link href={`/block/${block.height}`}>
              <div className="group bg-card hover:bg-muted/30 border border-border/50 hover:border-primary/20 rounded-xl p-4 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0 font-bold text-lg">
                      Bk
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                          #{block.height}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-mono">
                          {block.hash.substring(0, 8)}...
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          Miner: <span className="text-primary/80 font-medium truncate max-w-[100px]">{block.miner}</span>
                        </span>
                        <span>•</span>
                        <span>{block.txCount} txs</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex flex-col items-end gap-1">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground bg-muted/50 px-2 py-1 rounded-md">
                      <Clock className="w-3 h-3" />
                      {formatDistanceToNow(new Date(block.timestamp), { addSuffix: true })}
                    </div>
                    <span className="text-sm font-semibold text-foreground">
                      {block.reward} MEE
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </AnimatePresence>
      <Link href="/blocks">
        <button className="w-full py-3 mt-2 text-sm font-medium text-muted-foreground hover:text-primary transition-colors flex items-center justify-center gap-1 group">
          View all blocks
          <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </Link>
    </div>
  );
}
