"use client";

import type { ReactNode } from "react";
import { Line, LineChart } from "recharts";
import { Info } from "lucide-react";
import { Card } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { Delta, StatusPill, fmtNum, periodLabel } from "@/components/dash";

export type SparkPoint = { period: string; value: number };

// Small "(i)" affordance that reveals a metric's definition / formula / window on hover.
export function InfoTip({ children }: { children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" aria-label="How this metric is calculated" className="text-muted-foreground/50 transition-colors hover:text-foreground">
          <Info className="size-3.5" />
        </button>
      </TooltipTrigger>
      <TooltipContent className="space-y-1">{children}</TooltipContent>
    </Tooltip>
  );
}

// A compact line trend with a hover tooltip that shows the value for each period.
export function Spark({ data, label, grain, fmt = fmtNum, color = "var(--primary)", className }: {
  data: SparkPoint[]; label: string; grain: string; fmt?: (n: number) => string; color?: string; className?: string;
}) {
  const cfg: ChartConfig = { value: { label, color } };
  return (
    <ChartContainer config={cfg} className={cn("mt-3 h-12 w-full", className)}>
      <LineChart data={data} margin={{ top: 4, bottom: 0, left: 0, right: 0 }}>
        <ChartTooltip
          cursor={false}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const p = payload[0].payload as SparkPoint;
            return (
              <div className="rounded-md border bg-popover px-2.5 py-1.5 text-xs shadow-md">
                <div className="font-medium">{periodLabel(p.period, grain)}</div>
                <div className="text-muted-foreground">{label}: <span className="font-semibold tabular-nums text-foreground">{fmt(p.value)}</span></div>
              </div>
            );
          }}
        />
        <Line type="monotone" dataKey="value" stroke="var(--color-value)" strokeWidth={2} dot={false} />
      </LineChart>
    </ChartContainer>
  );
}

// North-star / leading-indicator stat card: title + info tooltip + value + delta + sparkline.
export function MetricCard({ title, info, value, sub, hint, delta, deltaLabel, ok, spark, grain, sparkFmt, accent }: {
  title: string; info?: ReactNode; value: string; sub?: ReactNode; hint?: string; delta?: number; deltaLabel?: string;
  ok?: boolean; spark?: SparkPoint[]; grain: string; sparkFmt?: (n: number) => string; accent?: string;
}) {
  return (
    <Card className="gap-0 p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {title}{info && <InfoTip>{info}</InfoTip>}
        </span>
        {ok !== undefined && <StatusPill ok={ok} />}
      </div>
      <div className="mt-1.5 flex items-baseline gap-2">
        <span className="text-3xl font-bold tracking-tight tabular-nums">{value}</span>
        {sub && <span className="text-xs font-medium text-muted-foreground">{sub}</span>}
      </div>
      {delta !== undefined && <div className="mt-1.5"><Delta value={delta} label={deltaLabel ?? ""} /></div>}
      {delta === undefined && hint && <div className="mt-1.5 text-sm text-muted-foreground">{hint}</div>}
      {spark && spark.length > 1 && <Spark data={spark} label={title} grain={grain} fmt={sparkFmt} color={accent} />}
    </Card>
  );
}
