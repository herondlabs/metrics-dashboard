"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { useOverview } from "@/lib/use-overview";
import { ErrorCard, Kpi, Section, fmtCompact, fmtNum, fmtPct, fmtPctRaw, fmtUsd } from "@/components/dash";

export default function WalletPage() {
  const { data, error } = useOverview();
  if (error) return <ErrorCard error={error} />;

  return (
    <main className="mx-auto max-w-[1180px] px-6 pb-24">
      <header className="border-b py-8">
        <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
          <span className="h-0.5 w-5 rounded bg-primary" /> Herond Analytics · Internal
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Wallet</h1>
            <p className="mt-2 max-w-[58ch] text-muted-foreground">
              The in-browser Web3 wallet, measured as a feature of the browser — adoption, creation funnel, swaps and backup discipline.
            </p>
          </div>
          {data && <Badge variant="secondary" className="gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />as of {data.pulse.data_as_of}</Badge>}
        </div>
      </header>

      {!data ? (
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>
      ) : (() => {
        const swapNow = data.walletSwap.at(-1)?.success_rate ?? 0;
        const backupNow = data.walletBackup.at(-1)?.backup_pct ?? 0;
        const penetration = data.walletKpi.wallet_mau / (data.pulse.mobile_mau + data.pulse.desktop_mau);
        const newClean = data.walletNew.filter((p) => p.period !== "2026-04"); // drop the April bot spike
        return (
          <>
            <Section title="Adoption" aside={<span className="text-sm text-muted-foreground">a feature of the browser, not a separate product</span>}>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                <Kpi title="Wallet penetration" value={fmtPct(penetration)} hint="wallet MAU ÷ browser MAU" />
                <Kpi title="Wallet MAU" value={fmtNum(data.walletKpi.wallet_mau)} hint="monthly active wallets" />
                <Kpi title="New wallets / mo" value={fmtNum(data.walletKpi.new_wallets)} hint="latest month, organic" />
                <Kpi title="Cumulative swap volume" value={fmtUsd(data.totals.swap_volume)} hint="98.5% on BSC" />
                <Kpi title="Swap success rate" value={fmtPctRaw(swapNow)} ok={swapNow >= 80} hint="latest month" />
                <Kpi title="Backup adoption" value={fmtPctRaw(backupNow)} ok={backupNow >= 25} hint="of new wallets, latest month" />
              </div>
            </Section>

            <Section title="Creation funnel & chain mix">
              <div className="grid gap-4 lg:grid-cols-2">
                <Card className="p-5">
                  <h3 className="mb-3 text-sm font-semibold">Wallet creation funnel <span className="font-normal text-muted-foreground">· ~38% leak after password</span></h3>
                  <ChartContainer config={{ unique_users: { label: "Users", color: "var(--chart-3)" } }} className="h-[280px] w-full">
                    <BarChart data={data.funnel} layout="vertical" margin={{ left: 8, right: 16 }}>
                      <CartesianGrid horizontal={false} />
                      <XAxis type="number" tickFormatter={(v) => fmtCompact(v as number)} tickLine={false} axisLine={false} />
                      <YAxis type="category" dataKey="step_label" width={150} tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="unique_users" fill="var(--color-unique_users)" radius={4} />
                    </BarChart>
                  </ChartContainer>
                </Card>
                <Card className="p-5">
                  <h3 className="mb-3 text-sm font-semibold">Swap volume by chain <span className="font-normal text-muted-foreground">· BSC ≈ 98.5%</span></h3>
                  <ChartContainer config={{ volume_usd: { label: "Volume", color: "var(--chart-4)" } }} className="h-[280px] w-full">
                    <BarChart data={data.chain} layout="vertical" margin={{ left: 8, right: 16 }}>
                      <CartesianGrid horizontal={false} />
                      <XAxis type="number" tickFormatter={(v) => fmtUsd(v as number)} tickLine={false} axisLine={false} />
                      <YAxis type="category" dataKey="chain_name" width={80} tickLine={false} axisLine={false} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="volume_usd" fill="var(--color-volume_usd)" radius={4} />
                    </BarChart>
                  </ChartContainer>
                </Card>
              </div>
            </Section>

            <Section title="Trends" aside={<span className="text-sm text-muted-foreground">monthly</span>}>
              <div className="grid gap-4 lg:grid-cols-2">
                <Card className="p-5">
                  <h3 className="mb-3 text-sm font-semibold">New wallets / month <span className="font-normal text-muted-foreground">· organic</span></h3>
                  <ChartContainer config={{ new_wallets: { label: "New wallets", color: "var(--chart-2)" } }} className="h-[260px] w-full">
                    <BarChart data={newClean} margin={{ left: 4, right: 8, top: 8 }}>
                      <CartesianGrid vertical={false} />
                      <XAxis dataKey="period" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} />
                      <YAxis tickLine={false} axisLine={false} width={40} tickFormatter={(v) => fmtCompact(v as number)} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="new_wallets" fill="var(--color-new_wallets)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ChartContainer>
                  <p className="mt-2 text-xs text-muted-foreground">April 2026 (205K) is excluded — a bot/airdrop spike, not organic signups.</p>
                </Card>
                <Card className="p-5">
                  <h3 className="mb-3 text-sm font-semibold">Swap success rate / month <span className="font-normal text-amber-600">· slipping to ~68%</span></h3>
                  <ChartContainer config={{ success_rate: { label: "Success", color: "var(--primary)" } }} className="h-[260px] w-full">
                    <LineChart data={data.walletSwap} margin={{ left: 4, right: 12, top: 8 }}>
                      <CartesianGrid vertical={false} />
                      <XAxis dataKey="period" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} />
                      <YAxis domain={[50, 100]} tickFormatter={(v) => `${v}%`} tickLine={false} axisLine={false} width={40} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Line type="monotone" dataKey="success_rate" stroke="var(--color-success_rate)" strokeWidth={2.5} dot={{ r: 3 }} />
                    </LineChart>
                  </ChartContainer>
                </Card>
              </div>
            </Section>

            <Section title="What to do next">
              <div className="grid gap-4 lg:grid-cols-3">
                {[
                  { tone: "text-red-600", head: "🔴 Fix first", items: ["Wallet creation failures (~38% after password confirm)", "Swap success rate sliding (92% → ~68%)", "Investigate BSC concentration risk (98.5% of volume)"] },
                  { tone: "text-amber-600", head: "🟡 Invest in", items: ["Drive penetration from active browser users (~1.7% today)", "Day-1 / day-7 return hooks for new wallets", "Multi-chain depth beyond BSC"] },
                  { tone: "text-emerald-600", head: "🟢 Protect", items: ["Backup adoption climbing (0% → ~29%)", "Real swap volume ($3.6M lifetime)", "Organic-only measurement (bots filtered)"] },
                ].map((col) => (
                  <Card key={col.head} className="p-5">
                    <h3 className={`mb-3 text-sm font-semibold ${col.tone}`}>{col.head}</h3>
                    <ul className="space-y-2 text-sm text-muted-foreground">{col.items.map((it) => <li key={it} className="border-b pb-2 last:border-0 last:pb-0">{it}</li>)}</ul>
                  </Card>
                ))}
              </div>
            </Section>

            <Section title="Methodology & data quality">
              <ul className="space-y-1.5 text-sm text-muted-foreground">
                <li><strong className="text-foreground">Penetration</strong> — wallet MAU ÷ browser MAU; rough (denominators span platform-bucket noise) but directionally low single-digit %.</li>
                <li><strong className="text-foreground">April 2026</strong> — the 205K new-wallet spike is a bot/airdrop event; excluded from the trend, flagged in lifetime totals.</li>
                <li><strong className="text-foreground">Jan–Apr volume gap</strong> — a known tracking-pipeline gap (zeros), recovered from May.</li>
                <li><strong className="text-foreground">Organic only</strong> — excludes <code>script</code>-tagged bot traffic; queried client-side from parquet via DuckDB-WASM.</li>
              </ul>
            </Section>
          </>
        );
      })()}
    </main>
  );
}
