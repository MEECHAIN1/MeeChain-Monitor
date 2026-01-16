import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface StatsCardProps {
  title: string;
  value: string | number;
  subValue?: string;
  icon: ReactNode;
  trend?: "up" | "down" | "neutral";
  className?: string;
}

export function StatsCard({ title, value, subValue, icon, trend, className }: StatsCardProps) {
  return (
    <div className={cn(
      "bg-card rounded-2xl p-6 border border-border shadow-sm hover:shadow-md transition-all duration-300 group",
      className
    )}>
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <h3 className="text-2xl font-bold tracking-tight text-foreground group-hover:text-primary transition-colors">
            {value}
          </h3>
          {subValue && (
            <p className="text-xs text-muted-foreground/80 font-medium">
              {subValue}
            </p>
          )}
        </div>
        <div className="p-3 bg-primary/5 rounded-xl text-primary group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
          {icon}
        </div>
      </div>
      {trend && (
        <div className="mt-4 flex items-center gap-1 text-xs font-medium">
          <span className={cn(
            "px-1.5 py-0.5 rounded",
            trend === "up" ? "bg-green-500/10 text-green-600" : 
            trend === "down" ? "bg-red-500/10 text-red-600" : 
            "bg-gray-500/10 text-gray-600"
          )}>
            {trend === "up" ? "+2.5%" : trend === "down" ? "-1.2%" : "0%"}
          </span>
          <span className="text-muted-foreground">vs last 24h</span>
        </div>
      )}
    </div>
  );
}
