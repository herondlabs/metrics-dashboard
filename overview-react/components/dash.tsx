"use client";

import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const nf = new Intl.NumberFormat("en-US");
const cf = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
export const fmtNum = (n: number) => nf.format(Math.round(n));
export const fmtCompact = (n: number) => cf.format(n);
export const fmtUsd = (n: number) => "$" + cf.format(n);
export const fmtPct = (n: number) => (n * 100).toFixed(1) + "%";
export const fmtPct0 = (n: number) => Math.round(n * 100) + "%";
// success_rate / backup_pct come back already on a 0–100 scale.
export const fmtPctRaw = (n: number) => n.toFixed(1) + "%";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-05" → "May 2026"
export function monthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m || m < 1 || m > 12) return ym;
  return `${MONTHS[m - 1]} ${y}`;
}

// Monday ISO date "2026-06-15" → "Jun 15–21" (or "Jun 29 – Jul 5" across a month edge).
export function weekRangeLabel(iso: string): string {
  const start = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(start.getTime())) return iso;
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 6);
  const sm = MONTHS[start.getUTCMonth()], em = MONTHS[end.getUTCMonth()];
  const sd = start.getUTCDate(), ed = end.getUTCDate();
  return sm === em ? `${sm} ${sd}–${ed}` : `${sm} ${sd} – ${em} ${ed}`;
}

// Format a series period key for the active grain.
export function periodLabel(period: string, grain: string): string {
  return grain === "week" ? weekRangeLabel(period) : monthLabel(period);
}

export function Delta({ value, label }: { value: number; label: string }) {
  const up = value >= 0;
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <span className={cn("font-semibold tabular-nums", up ? "text-emerald-600" : "text-red-600")}>
        {up ? "▲" : "▼"} {fmtPct(Math.abs(value))}
      </span>
      <span className="text-muted-foreground">{label}</span>
    </span>
  );
}

export function StatusPill({ ok }: { ok: boolean }) {
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
      ok ? "bg-emerald-500/15 text-emerald-600" : "bg-amber-500/15 text-amber-600")}>{ok ? "on track" : "watch"}</span>
  );
}

export function Kpi({ title, value, delta, deltaLabel, hint, ok }: {
  title: string; value: string; delta?: number; deltaLabel?: string; hint?: string; ok?: boolean;
}) {
  return (
    <Card className="gap-0 p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{title}</span>
        {ok !== undefined && <StatusPill ok={ok} />}
      </div>
      <div className="mt-1.5 text-3xl font-bold tracking-tight tabular-nums">{value}</div>
      {delta !== undefined ? <div className="mt-1.5"><Delta value={delta} label={deltaLabel ?? ""} /></div>
        : hint ? <div className="mt-1.5 text-sm text-muted-foreground">{hint}</div> : null}
    </Card>
  );
}

export function Section({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="mt-10">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="border-l-4 border-primary pl-3 text-xl font-bold tracking-tight">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function ErrorCard({ error }: { error: string }) {
  return <main className="mx-auto max-w-2xl p-10"><Card className="p-6"><h1 className="font-semibold text-red-600">Failed to load data</h1><p className="mt-2 text-sm text-muted-foreground">{error}</p></Card></main>;
}
