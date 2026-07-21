"use client";

import { useMemo } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ChartContainer, ChartTooltip, ChartTooltipContent,
} from "@/components/ui/chart";
import { Section, ErrorCard, Delta, fmtNum, fmtCompact, monthLabel } from "@/components/dash";
import { useOverview } from "@/lib/use-overview";
import { pivotSeries } from "@/lib/data";
import { useWeb3 } from "@/lib/web3";

const APRIL = "2026-04"; // one-time acquisition-campaign spike; excluded from organic trends.
const CAT_LABEL: Record<string, string> = {
  "DePIN/farm": "DePIN / airdrop", "CEX": "Exchanges (CEX)", "Wallet/infra": "Wallet & data tools",
  "Quest/airdrop": "Quest platforms", "DeFi/DEX": "DeFi / DEX", "NFT": "NFT",
};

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
    // Latest COMPLETE month only: drop the in-progress (data_as_of) month so a 6-day
    // partial doesn't read as a crash, plus the April bot campaign.
    const asOf = String(data.pulse.data_as_of).replace(/\D/g, ""); // e.g. "20260705"
    const curMonth = asOf.length >= 6 ? `${asOf.slice(0, 4)}-${asOf.slice(4, 6)}` : ""; // "2026-07"
    const complete = <T extends { period: string }>(a: T[]) =>
      a.filter((p) => p.period !== APRIL && (!curMonth || p.period < curMonth));
    // Browser MAU per month (all platforms), organic; in-progress month & April excluded.
    const piv = complete(pivotSeries(data.monthly).data
      .map((p) => ({ period: p.period as string, mau: Object.keys(p).filter((k) => k !== "period").reduce((s, k) => s + (Number(p[k]) || 0), 0) }))
      .sort((a, b) => a.period.localeCompare(b.period)));
    const mauLast = piv.at(-1), mauPrev = piv.at(-2);
    const mauMoM = mauPrev?.mau ? mauLast!.mau / mauPrev.mau - 1 : 0;
    const dl = complete(data.downloads.map((d) => ({ period: d.period, downloads: d.Android + d.iOS + d.Desktop })).sort((a, b) => a.period.localeCompare(b.period)));
    const dlLast = dl.at(-1), dlPrev = dl.at(-2);
    const dlMoM = dlPrev?.downloads ? dlLast!.downloads / dlPrev.downloads - 1 : 0;
    const maw = complete(data.walletMtu.map((m) => ({ period: m.period, maw: m.active_wallets })));
    // compact monthly table (organic months)
    const byPeriod = new Map<string, { period: string; mau: number; downloads: number; maw: number; new_wallets: number }>();
    for (const r of piv) byPeriod.set(r.period, { period: r.period, mau: r.mau, downloads: 0, maw: 0, new_wallets: 0 });
    for (const r of dl) { const e = byPeriod.get(r.period); if (e) e.downloads = r.downloads; }
    for (const m of data.walletMauMonthly) { const e = byPeriod.get(m.period); if (e) e.maw = m.mau; }
    for (const n of data.walletNew) { const e = byPeriod.get(n.period); if (e) e.new_wallets = n.new_wallets; }
    const table = Array.from(byPeriod.values()).sort((a, b) => a.period.localeCompare(b.period)).slice(-6);
    return { piv, mauLast, mauMoM, dl, dlLast, dlMoM, maw, table };
  }, [data]);

  const web3Comp = useMemo(() => {
    if (!web3) return [];
    const tot = web3.category.reduce((s, c) => s + c.anons, 0) || 1;
    return web3.category.map((c) => ({ label: CAT_LABEL[c.category] ?? c.category, share: c.anons / tot }));
  }, [web3]);

  if (error) return <ErrorCard error={error} />;

  return (
    <main className="mx-auto max-w-[1180px] px-6 pb-24">
      {/* dark brand header strip */}
      <div className="-mx-6 mb-8 bg-[#1a1a2e] px-6 py-6 text-white">
        <h1 className="text-xl font-semibold">Herond Metrics Snapshot</h1>
        <p className="mt-1 text-[13px] text-[#8892b0]">
          Data as of <strong className="text-white">{data?.pulse.data_as_of ?? "…"}</strong>
          <span className="mx-2 opacity-50">|</span>Refreshed daily
          <span className="mx-2 opacity-50">|</span>Investor &amp; partner view
        </p>
      </div>

      {!data || !v ? (
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>
      ) : (
        <>
          {/* 6-KPI headline row */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <KpiCard label={`MAU · ${monthLabel(v.mauLast?.period ?? "")}`} value={fmtCompact(v.mauLast?.mau ?? 0)} delta={v.mauMoM} deltaLabel="MoM" />
            <KpiCard label={`Mobile MAU · ${monthLabel(v.mauLast?.period ?? "")}`} value={fmtCompact(data.pulse.mobile_mau)} sub="Android + iOS" />
            <KpiCard label={`Downloads · ${monthLabel(v.dlLast?.period ?? "")}`} value={fmtCompact(v.dlLast?.downloads ?? 0)} delta={v.dlMoM} deltaLabel="MoM" />
            <KpiCard label="Web3 audience" value={`${web3 ? web3.metrics.web3_pct : "…"}%`} sub="engage with web3" accent />
            <KpiCard label="Wallet owners" value={`${web3 ? web3.metrics.wallet_owner_pct : "…"}%`} sub="hold a crypto wallet" accent />
            <KpiCard label="Active wallets" value={fmtNum(data.walletKpi.wallet_mau)} sub="monthly, on-chain signing" />
          </div>
          <p className="mt-2.5 text-xs text-muted-foreground">
            Monthly figures (MAU, Mobile MAU, Downloads) use the latest <strong className="text-foreground">complete</strong> month, <strong className="text-foreground">{monthLabel(v.mauLast?.period ?? "")}</strong>. The in-progress month is excluded so a partial count doesn&apos;t read as a drop.
          </p>

          {/* GROWTH */}
          <Section title="Growth" aside={<span className="text-sm text-muted-foreground">monthly · organic</span>}>
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="gap-0 p-5">
                <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Monthly active users</div>
                <ChartContainer config={{ mau: { label: "MAU", color: "#3373f6" } }} className="mt-2 h-[210px] w-full">
                  <AreaChart data={v.piv} margin={{ left: 4, right: 8, top: 8 }}>
                    <defs><linearGradient id="snMau" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--color-mau)" stopOpacity={0.3} /><stop offset="100%" stopColor="var(--color-mau)" stopOpacity={0.02} /></linearGradient></defs>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="period" tickFormatter={(p) => monthLabel(String(p)).replace(/ \d{4}$/, "")} tickLine={false} axisLine={false} className="text-xs" minTickGap={16} />
                    <YAxis tickFormatter={fmtCompact} tickLine={false} axisLine={false} width={40} className="text-xs" />
                    <ChartTooltip content={<ChartTooltipContent labelFormatter={(l) => monthLabel(String(l))} />} />
                    <Area type="monotone" dataKey="mau" stroke="var(--color-mau)" strokeWidth={2.4} fill="url(#snMau)" />
                  </AreaChart>
                </ChartContainer>
              </Card>
              <Card className="gap-0 p-5">
                <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">App &amp; browser downloads</div>
                <ChartContainer config={{ downloads: { label: "Downloads", color: "#f59e0b" } }} className="mt-2 h-[210px] w-full">
                  <BarChart data={v.dl} margin={{ left: 4, right: 8, top: 8 }}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="period" tickFormatter={(p) => monthLabel(String(p)).replace(/ \d{4}$/, "")} tickLine={false} axisLine={false} className="text-xs" minTickGap={16} />
                    <YAxis tickFormatter={fmtCompact} tickLine={false} axisLine={false} width={40} className="text-xs" />
                    <ChartTooltip cursor={false} content={<ChartTooltipContent labelFormatter={(l) => monthLabel(String(l))} />} />
                    <Bar dataKey="downloads" fill="var(--color-downloads)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ChartContainer>
              </Card>
            </div>
          </Section>

          {/* WEB3 AUDIENCE */}
          <Section title="A crypto-native audience" aside={<span className="text-sm text-muted-foreground">early signal · newly measured</span>}>
            <div className="grid gap-4 lg:grid-cols-3">
              <Card className="gap-0 p-6 lg:col-span-1">
                <div className="text-4xl font-bold tabular-nums text-primary">{web3 ? web3.metrics.web3_pct : "…"}%</div>
                <div className="mt-1 text-sm font-medium">of active browsers engage with web3</div>
                <div className="mt-2 text-xs leading-relaxed text-muted-foreground">Users actively visiting DePIN, exchanges and DeFi apps, and <strong className="text-foreground">{web3 ? web3.metrics.wallet_owner_pct : "…"}%</strong> already hold a crypto wallet in-browser.</div>
              </Card>
              <Card className="gap-0 p-5 lg:col-span-2">
                <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">What our web3 users engage with</div>
                <div className="mt-3 space-y-2.5">
                  {web3Comp.map((c) => (
                    <div key={c.label} className="flex items-center gap-3">
                      <span className="w-32 flex-none text-xs text-muted-foreground">{c.label}</span>
                      <span className="h-4 flex-1 overflow-hidden rounded bg-muted"><span className="block h-full rounded bg-primary" style={{ width: `${Math.max(2, c.share * 100)}%` }} /></span>
                      <span className="w-10 flex-none text-right text-xs font-semibold tabular-nums">{Math.round(c.share * 100)}%</span>
                    </div>
                  ))}
                  {!web3 && <div className="text-sm text-muted-foreground">…</div>}
                </div>
                <div className="mt-3 text-xs text-muted-foreground">Share of web3-engaged users by category. Skew to DePIN / airdrop and exchanges shows a crypto-earning-oriented base.</div>
              </Card>
            </div>
          </Section>

          {/* WALLET */}
          <Section title="In-browser wallet" aside={<span className="text-sm text-muted-foreground">on-chain signing wallets · monthly</span>}>
            <Card className="gap-0 p-5">
              <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Monthly active wallets</div>
              <ChartContainer config={{ maw: { label: "Active wallets", color: "#16c784" } }} className="mt-2 h-[200px] w-full">
                <LineChart data={v.maw} margin={{ left: 4, right: 8, top: 8 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="period" tickFormatter={(p) => monthLabel(String(p)).replace(/ \d{4}$/, "")} tickLine={false} axisLine={false} className="text-xs" minTickGap={16} />
                  <YAxis tickFormatter={fmtCompact} tickLine={false} axisLine={false} width={40} className="text-xs" />
                  <ChartTooltip content={<ChartTooltipContent labelFormatter={(l) => monthLabel(String(l))} />} />
                  <Line type="monotone" dataKey="maw" stroke="var(--color-maw)" strokeWidth={2.4} dot={false} />
                </LineChart>
              </ChartContainer>
            </Card>
          </Section>

          {/* MONTHLY TABLE */}
          <Section title="Monthly summary">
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
                    ["Monthly active users", (r: typeof v.table[number]) => fmtNum(r.mau)],
                    ["Downloads", (r: typeof v.table[number]) => fmtNum(r.downloads)],
                    ["Active wallets", (r: typeof v.table[number]) => fmtNum(r.maw)],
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
              Live from product analytics. Trends show organic activity; a one-time April 2026 acquisition campaign is excluded. Web3 and wallet-ownership are newly instrumented signals (since late June 2026).
            </p>
          </Section>
        </>
      )}
    </main>
  );
}
