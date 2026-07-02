"use client";

import { useMemo } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, XAxis, YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig,
} from "@/components/ui/chart";
import { Section, ErrorCard, Delta, fmtNum, fmtCompact, monthLabel } from "@/components/dash";
import { useOverview } from "@/lib/use-overview";
import { pivotSeries } from "@/lib/data";
import { useWeb3 } from "@/lib/web3";

const PIE = ["#3373f6", "#6633ff", "#16c784", "#f59e0b", "#0094c7", "#e0264f"];

function KpiCard({ label, value, delta, deltaLabel, sub, accent }: {
  label: string; value: string; delta?: number; deltaLabel?: string; sub?: string; accent?: boolean;
}) {
  return (
    <Card className={"gap-0 p-4" + (accent ? " border-primary/40 bg-primary/[0.04]" : "")}>
      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className="mt-1.5 text-[1.7rem] font-bold leading-none tracking-tight tabular-nums">{value}</span>
      {delta !== undefined ? <span className="mt-1.5"><Delta value={delta} label={deltaLabel ?? ""} /></span>
        : sub ? <span className="mt-1.5 text-xs font-medium text-muted-foreground">{sub}</span> : null}
    </Card>
  );
}

export default function Page() {
  const { data, error } = useOverview();
  const { data: web3 } = useWeb3();

  const v = useMemo(() => {
    if (!data) return null;
    // Browser MAU per month (all platforms), from the long monthly series.
    const piv = pivotSeries(data.monthly).data
      .map((p) => ({ period: p.period as string, mau: Object.keys(p).filter((k) => k !== "period").reduce((s, k) => s + (Number(p[k]) || 0), 0) }))
      .sort((a, b) => a.period.localeCompare(b.period));
    const mauLast = piv.at(-1), mauPrev = piv.at(-2);
    const mauMoM = mauPrev?.mau ? mauLast!.mau / mauPrev.mau - 1 : 0;
    const dl = data.downloads.map((d) => ({ period: d.period, downloads: d.Android + d.iOS + d.Desktop })).sort((a, b) => a.period.localeCompare(b.period));
    const dlLast = dl.at(-1), dlPrev = dl.at(-2);
    const dlMoM = dlPrev?.downloads ? dlLast!.downloads / dlPrev.downloads - 1 : 0;
    const maw = data.walletMtu.map((m) => ({ period: m.period, maw: m.active_wallets }));
    // compact monthly table (last 7 months)
    const byPeriod = new Map<string, { period: string; mau: number; downloads: number; maw: number; new_wallets: number }>();
    for (const r of piv) byPeriod.set(r.period, { period: r.period, mau: r.mau, downloads: 0, maw: 0, new_wallets: 0 });
    for (const r of dl) { const e = byPeriod.get(r.period); if (e) e.downloads = r.downloads; }
    for (const m of data.walletMauMonthly) { const e = byPeriod.get(m.period); if (e) e.maw = m.mau; }
    for (const n of data.walletNew) { const e = byPeriod.get(n.period); if (e) e.new_wallets = n.new_wallets; }
    const table = Array.from(byPeriod.values()).sort((a, b) => a.period.localeCompare(b.period)).slice(-7);
    return { piv, mauLast, mauMoM, dl, dlLast, dlMoM, maw, table };
  }, [data]);

  if (error) return <ErrorCard error={error} />;

  return (
    <main className="mx-auto max-w-[1180px] px-6 pb-24">
      {/* dark brand header strip */}
      <div className="-mx-6 mb-8 bg-[#1a1a2e] px-6 py-6 text-white">
        <h1 className="text-xl font-semibold">Herond Metrics Snapshot</h1>
        <p className="mt-1 text-[13px] text-[#8892b0]">
          Data as of <strong className="text-white">{data?.pulse.data_as_of ?? "…"}</strong>
          <span className="mx-2 opacity-50">|</span>Refreshed daily
          <span className="mx-2 opacity-50">|</span>Investor / partner view
        </p>
      </div>

      {!data || !v ? (
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>
      ) : (
        <>
          {/* 6-KPI grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <KpiCard label={`MAU · ${monthLabel(v.mauLast?.period ?? "")}`} value={fmtCompact(v.mauLast?.mau ?? 0)} delta={v.mauMoM} deltaLabel="MoM" />
            <KpiCard label="Mobile MAU" value={fmtCompact(data.pulse.mobile_mau)} sub={`Android + iOS`} />
            <KpiCard label={`Downloads · ${monthLabel(v.dlLast?.period ?? "")}`} value={fmtCompact(v.dlLast?.downloads ?? 0)} delta={v.dlMoM} deltaLabel="MoM" />
            <KpiCard label="Web3 Audience" value={`${web3 ? web3.summary.web3_pct : "…"}%`} sub="of external browsers · domain_view" accent />
            <KpiCard label="Wallet MAW" value={fmtNum(data.walletKpi.wallet_mau)} sub="signing wallets / mo" />
            <KpiCard label="New wallets" value={fmtNum(data.walletKpi.new_wallets)} sub="last month" />
          </div>

          {/* 2x2 charts */}
          <Section title="Trends">
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="gap-0 p-5">
                <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Browser MAU · monthly</div>
                <ChartContainer config={{ mau: { label: "MAU", color: "#3373f6" } }} className="mt-2 h-[200px] w-full">
                  <AreaChart data={v.piv} margin={{ left: 4, right: 8, top: 8 }}>
                    <defs><linearGradient id="snMau" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--color-mau)" stopOpacity={0.3} /><stop offset="100%" stopColor="var(--color-mau)" stopOpacity={0.02} /></linearGradient></defs>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="period" tickFormatter={(p) => monthLabel(String(p)).replace(/ \d{4}$/, "")} tickLine={false} axisLine={false} className="text-xs" minTickGap={16} />
                    <YAxis tickFormatter={fmtCompact} tickLine={false} axisLine={false} width={40} className="text-xs" />
                    <ChartTooltip content={<ChartTooltipContent labelFormatter={(l) => monthLabel(String(l))} />} />
                    <Area type="monotone" dataKey="mau" stroke="var(--color-mau)" strokeWidth={2.2} fill="url(#snMau)" />
                  </AreaChart>
                </ChartContainer>
              </Card>
              <Card className="gap-0 p-5">
                <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Downloads per month</div>
                <ChartContainer config={{ downloads: { label: "Downloads", color: "#f59e0b" } }} className="mt-2 h-[200px] w-full">
                  <BarChart data={v.dl} margin={{ left: 4, right: 8, top: 8 }}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="period" tickFormatter={(p) => monthLabel(String(p)).replace(/ \d{4}$/, "")} tickLine={false} axisLine={false} className="text-xs" minTickGap={16} />
                    <YAxis tickFormatter={fmtCompact} tickLine={false} axisLine={false} width={40} className="text-xs" />
                    <ChartTooltip cursor={false} content={<ChartTooltipContent labelFormatter={(l) => monthLabel(String(l))} />} />
                    <Bar dataKey="downloads" fill="var(--color-downloads)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ChartContainer>
              </Card>
              <Card className="gap-0 p-5">
                <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Web3 Audience · composition</div>
                <div className="mt-0.5 text-xs text-muted-foreground/80">distinct anon by web3 category (non-Herond, ~3d)</div>
                {web3 && (
                  <ChartContainer config={{ anons: { label: "Anons", color: "#6633ff" } }} className="mt-2 h-[200px] w-full">
                    <BarChart data={web3.category} layout="vertical" margin={{ left: 8, right: 24 }}>
                      <XAxis type="number" tickFormatter={fmtCompact} tickLine={false} axisLine={false} className="text-xs" />
                      <YAxis type="category" dataKey="category" width={92} tickLine={false} axisLine={false} className="text-xs" />
                      <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                      <Bar dataKey="anons" radius={[0, 4, 4, 0]}>{web3.category.map((c, i) => <Cell key={c.category} fill={PIE[i % PIE.length]} />)}</Bar>
                    </BarChart>
                  </ChartContainer>
                )}
              </Card>
              <Card className="gap-0 p-5">
                <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Monthly Active Wallets (signing)</div>
                <ChartContainer config={{ maw: { label: "MAW", color: "#16c784" } }} className="mt-2 h-[200px] w-full">
                  <LineChart data={v.maw} margin={{ left: 4, right: 8, top: 8 }}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="period" tickFormatter={(p) => monthLabel(String(p)).replace(/ \d{4}$/, "")} tickLine={false} axisLine={false} className="text-xs" minTickGap={16} />
                    <YAxis tickFormatter={fmtCompact} tickLine={false} axisLine={false} width={40} className="text-xs" />
                    <ChartTooltip content={<ChartTooltipContent labelFormatter={(l) => monthLabel(String(l))} />} />
                    <Line type="monotone" dataKey="maw" stroke="var(--color-maw)" strokeWidth={2.2} dot={false} />
                  </LineChart>
                </ChartContainer>
              </Card>
            </div>
          </Section>

          {/* Web3 Audience highlight · now measured */}
          <Section title="Web3 Audience · now measured">
            <Card className="p-5">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-3xl font-bold tabular-nums text-primary">{web3 ? web3.summary.web3_pct : "…"}%</span>
                <span className="text-sm text-muted-foreground">of browsers that visited any external site touched a <strong className="text-foreground">web3 domain</strong>{web3 ? <> ({fmtNum(web3.summary.web3_anon)} / {fmtNum(web3.summary.total_anon)} anon)</> : null}.</span>
              </div>
              <p className="mt-2 max-w-[96ch] text-xs leading-relaxed text-muted-foreground">
                Replaces the old static <strong>18%</strong>. Measured from the new <code>domain_view</code> event (live ~2026-06-30) via <code>anon_token</code>,
                excluding Herond&apos;s own domains. Composition skews to <strong>DePIN / airdrop-farming</strong> (grass, gradient, nodepay…), then CEX, almost no DeFi/NFT.
                <strong> Caveats:</strong> only ~3 days of data; Windows-heavy coverage (iOS not tracked yet); a floor, some web3 domains may be unclassified.
              </p>
            </Card>
          </Section>

          {/* compact monthly table */}
          <Section title="Monthly metrics">
            <Card className="overflow-x-auto p-0">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3 text-left font-semibold">Metric</th>
                    {v.table.map((r) => <th key={r.period} className="px-4 py-3 text-right font-semibold">{monthLabel(r.period).replace(/ 20/, " '")}</th>)}
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {([
                    ["Browser MAU", (r: typeof v.table[number]) => fmtNum(r.mau)],
                    ["Downloads", (r: typeof v.table[number]) => fmtNum(r.downloads)],
                    ["Wallet MAW", (r: typeof v.table[number]) => fmtNum(r.maw)],
                    ["New wallets", (r: typeof v.table[number]) => fmtNum(r.new_wallets)],
                  ] as const).map(([label, fn]) => (
                    <tr key={label} className="border-b last:border-0">
                      <td className="px-4 py-2.5 text-left font-medium">{label}</td>
                      {v.table.map((r) => <td key={r.period} className="px-4 py-2.5 text-right">{fn(r)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
            <p className="mt-3 text-xs text-muted-foreground">
              Numbers are live from BigQuery (browser + wallet + domain_view). April 2026 carries a desktop bot-spike, treat that month as an anomaly.
            </p>
          </Section>
        </>
      )}
    </main>
  );
}
