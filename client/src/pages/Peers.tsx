import { Layout } from "@/components/Layout";
import { usePeers } from "@/hooks/use-blockchain";
import { Network, Globe, Clock, Signal } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function Peers() {
  const { data: peers, isLoading } = usePeers();

  return (
    <Layout>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold flex items-center gap-3">
            <Network className="w-7 h-7 text-primary" />
            Network Peers
          </h1>
          <div className="text-sm bg-card border px-3 py-1 rounded-md text-muted-foreground">
            {peers?.length || 0} active nodes
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
             {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 bg-muted/50 rounded-xl animate-pulse" />
             ))}
          </div>
        ) : (
          <div className="bg-card border rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-muted/30 border-b text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    <th className="px-6 py-4">Node Address</th>
                    <th className="px-6 py-4">Location</th>
                    <th className="px-6 py-4">Version</th>
                    <th className="px-6 py-4">Latency</th>
                    <th className="px-6 py-4">Last Seen</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {peers?.map((peer) => (
                    <tr key={peer.id} className="hover:bg-muted/10 transition-colors">
                      <td className="px-6 py-4 font-mono text-sm text-primary">
                        {peer.ip}
                      </td>
                      <td className="px-6 py-4 flex items-center gap-2">
                        <Globe className="w-4 h-4 text-muted-foreground" />
                        {peer.location}
                      </td>
                      <td className="px-6 py-4">
                        <span className="bg-blue-500/10 text-blue-600 px-2 py-1 rounded text-xs font-medium">
                          {peer.version}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Signal className={`w-4 h-4 ${peer.latency < 50 ? 'text-green-500' : 'text-yellow-500'}`} />
                          {peer.latency}ms
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {formatDistanceToNow(new Date(peer.lastSeen), { addSuffix: true })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {(!peers || peers.length === 0) && (
              <div className="p-8 text-center text-muted-foreground">
                No active peers found.
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
