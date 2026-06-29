"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, XAxis, YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import { loadOverview, pivotSeries, type Overview } from "@/lib/data";

type Grain = "week" | "month" | "all";

const nf = new Intl.NumberFormat("en-US");
const cf = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const fmtNum = (n: number) => nf.format(Math.round(n));
const fmtCompact = (n: number) => cf.format(n);
const fmtUsd = (n: number) => "$" + cf.format(n);
const fmtPct = (n: number) => (n * 100).toFixed(1) + "%";
const fmtPct0 = (n: number) => Math.round(n * 100) + "%";

const PLATFORM_COLOR: Record<string, string> = {
  Android: "var(--chart-2)", iOS: "var(--chart-4)", Windows: "var(--chart-1)", macOS: "var(--chart-5)",
};

function Delta({ value, label }: { value: number; label: string }) {
  const up = value >= 0;
  return (
    <div className="mt-1.5 flex items-center gap-1.5 text-sm">
      <span className={cn("font-semibold tabular-nums", up ? "text-emerald-600" : "text-red-600")}>
        {up ? "▲" : "▼"} {fmtPct(Math.abs(value))}
      </span>
      <span className="text-muted-foreground">{label}</span>
    </div>
  );
}

function Kpi({ title, value, delta, deltaLabel, hint }: {
  title: string; value: string; delta?: number; deltaLabel?: string; hint?: string;
}) {
  return (
    <Card className="gap-0 p-5">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{title}</div>
      <div className="mt-1.5 text-3xl font-bold tracking-tight tabular-nums">{value}</div>
      {delta !== undefined ? <Delta value={delta} label={deltaLabel ?? ""} /> : hint ? (
        <div className="mt-1.5 text-sm text-muted-foreground">{hint}</div>
      ) : null}
    </Card>
  );
}

const TONE: Record<string, string> = {
  bad: "border-l-red-500 bg-red-500/8",
  warn: "border-l-amber-500 bg-amber-500/10",
  good: "border-l-emerald-500 bg-emerald-500/10",
  info: "border-l-primary bg-primary/8",
};

function Insight({ tone, title, children }: { tone: keyof typeof TONE; title: string; children: React.ReactNode }) {
  return (
    <div className={cn("rounded-lg border-l-[3px] px-4 py-3", TONE[tone])}>
      <p className="text-sm"><span className="font-bold">{title}</span> {children}</p>
    </div>
  );
}

function Section({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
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

export default function Page() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [grain, setGrain] = useState<Grain>("week");

  useEffect(() => {
    loadOverview().then(setData).catch((e) => setError(String(e?.message ?? e)));
  }, []);

  const trend = useMemo(() => {
    if (!data) return { data: [], platforms: [] as string[] };
    return pivotSeries(grain === "week" ? data.weekly : data.monthly);
  }, [data, grain]);

  const trendConfig = useMemo<ChartConfig>(() => {
    const c: ChartConfig = {};
    for (const p of trend.platforms) c[p] = { label: p, color: PLATFORM_COLOR[p] ?? "var(--chart-3)" };
    return c;
  }, [trend.platforms]);

  if (error) {
    return <main className="mx-auto max-w-2xl p-10"><Card className="p-6"><h1 className="font-semibold text-red-600">Failed to load data</h1><p className="mt-2 text-sm text-muted-foreground">{error}</p></Card></main>;
  }

  return (
    <main className="mx-auto max-w-[1180px] px-6 pb-24">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b py-8">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
            <span className="h-0.5 w-5 rounded bg-primary" /> Herond Analytics · Internal
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Browser Pulse</h1>
          <p className="mt-2 max-w-[60ch] text-muted-foreground">
            Herond Browser product health — reach, habit and stability, plus the in-browser Wallet feature. Default is week-over-week; switch the period to re-scope the trend.
          </p>
        </div>
        <div className="flex flex-col items-end gap-3">
          {data && <Badge variant="secondary" className="gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Data as of {data.pulse.data_as_of}</Badge>}
          <ToggleGroup type="single" value={grain} onValueChange={(v) => v && setGrain(v as Grain)} variant="outline" size="sm">
            <ToggleGroupItem value="week">Week</ToggleGroupItem>
            <ToggleGroupItem value="month">Month</ToggleGroupItem>
            <ToggleGroupItem value="all">Last 12 mo</ToggleGroupItem>
          </ToggleGroup>
        </div>
      </header>

      {!data ? (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
      ) : (
        <>
          {/* A. Key headlines */}
          <Section title="Key headlines">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Kpi title="Total WAU (desktop + mobile)" value={fmtNum(data.pulse.total_wau)} delta={data.pulse.wau_wow} deltaLabel="WoW" />
              <Kpi title="WHU · habitual (≥3 days/wk)" value={fmtNum(data.pulse.total_whu)} delta={data.pulse.whu_wow} deltaLabel="WoW" />
              <Kpi title="New users / week" value={fmtNum(data.newUsers.new_cur)} delta={data.newUsers.new_wow} deltaLabel="WoW" />
              <Kpi title="Total DAU" value={fmtNum(data.pulse.total_dau)} hint="most recent day" />
              <Kpi title="Stickiness (DAU/WAU)" value={fmtPct(data.pulse.stickiness)} hint="depth of weekly use" />
              <Kpi title="Mobile MAU" value={fmtNum(data.pulse.mobile_mau)} delta={data.pulse.mobile_mau_mom} deltaLabel="MoM" />
              <Kpi title="Desktop WAU" value={fmtNum(data.pulse.desktop_wau)} delta={data.pulse.desktop_wow} deltaLabel="WoW" />
              <Kpi title="Crash-free (Android)" value={fmtPct(data.crash.android_cf)} hint="from app_exception" />
            </div>
          </Section>

          {/* B. Insights */}
          <Section title="What the numbers say">
            <div className="grid gap-3">
              {data.pulse.wau_wow < 0 ? (
                <Insight tone="bad" title="▼ Reach down.">
                  Total WAU {fmtPct(data.pulse.wau_wow)} WoW — biggest drag is{" "}
                  {data.pulse.mobile_wow < data.pulse.desktop_wow
                    ? <>Mobile ({fmtPct(data.pulse.mobile_wow)})</>
                    : <>Desktop ({fmtPct(data.pulse.desktop_wow)})</>}. Drill platform → OS below.
                </Insight>
              ) : (
                <Insight tone="good" title="▲ Reach up.">
                  Total WAU {fmtPct(data.pulse.wau_wow)} WoW — led by{" "}
                  {data.pulse.mobile_wow > data.pulse.desktop_wow
                    ? <>Mobile ({fmtPct(data.pulse.mobile_wow)})</>
                    : <>Desktop ({fmtPct(data.pulse.desktop_wow)})</>}.
                </Insight>
              )}
              {data.pulse.whu_wow < 0 ? (
                <Insight tone="warn" title="🟡 Habit softening.">
                  WHU (≥3 days/wk) {fmtPct(data.pulse.whu_wow)} WoW — fewer users returning as a daily habit, the leading indicator of future WAU.
                </Insight>
              ) : (
                <Insight tone="good" title="🟢 Habit building.">
                  WHU (≥3 days/wk) {fmtPct(data.pulse.whu_wow)} WoW — the habitual base that feeds future WAU is growing.
                </Insight>
              )}
              <Insight tone="bad" title="🔴 Wallet creation leaks.">
                Of everyone who confirms a password, ~38% never reach &ldquo;wallet created&rdquo; — the single biggest fixable funnel drop in the in-browser Wallet.
              </Insight>
              <Insight tone="info" title="ℹ️ Core browser features are dark.">
                Shield / VPN / search / set-default have no events yet — we can&rsquo;t see what users actually do in the browser. Instrumenting them is the biggest unlock.
              </Insight>
            </div>
          </Section>

          {/* C. Trend */}
          <Section
            title="Trend — active users"
            aside={<span className="text-sm text-muted-foreground">{grain === "week" ? "Weekly (recent clean weeks)" : "Monthly by OS"}</span>}
          >
            <Card className="p-5">
              <ChartContainer config={trendConfig} className="h-[300px] w-full">
                <AreaChart data={trend.data} margin={{ left: 4, right: 8, top: 8 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="period" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
                  <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v) => fmtCompact(v as number)} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  {trend.platforms.map((p) => (
                    <Area key={p} type="monotone" dataKey={p} stackId="1"
                      stroke={`var(--color-${p})`} fill={`var(--color-${p})`} fillOpacity={0.25} strokeWidth={2} />
                  ))}
                </AreaChart>
              </ChartContainer>
              <p className="mt-2 text-xs text-muted-foreground">
                {grain === "week"
                  ? "Recent weeks; the Mar–Apr 2026 bot-spike weeks are excluded (see methodology)."
                  : "⚠ April 2026 desktop is inflated by a tracking anomaly — read the desktop line with suspicion."}
              </p>
            </Card>
          </Section>

          {/* D. Reach & retention (Browser) */}
          <Section title="Reach & retention">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Kpi title="D1 retention (Android)" value={fmtPct(data.retDepth.d1)} hint="matured cohorts" />
              <Kpi title="D7 retention (Android)" value={fmtPct(data.retDepth.d7)} hint="matured cohorts" />
              <Kpi title="D30 retention (Android)" value={fmtPct(data.retDepth.d30)} hint="matured cohorts" />
              <Kpi title="Markets (≥100 users)" value={fmtNum(data.totals.markets)} hint="SEA / South Asia led" />
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <Card className="p-5">
                <h3 className="mb-3 text-sm font-semibold">Top markets (mobile)</h3>
                <ChartContainer config={{ users: { label: "Users", color: "var(--chart-2)" } }} className="h-[260px] w-full">
                  <BarChart data={data.geo} layout="vertical" margin={{ left: 8, right: 16 }}>
                    <CartesianGrid horizontal={false} />
                    <XAxis type="number" tickFormatter={(v) => fmtCompact(v as number)} tickLine={false} axisLine={false} />
                    <YAxis type="category" dataKey="country" width={92} tickLine={false} axisLine={false} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="users" fill="var(--color-users)" radius={4} />
                  </BarChart>
                </ChartContainer>
              </Card>

              <Card className="p-5">
                <h3 className="mb-3 text-sm font-semibold">Windows week-1 retention <span className="font-normal text-emerald-600">· 9% → 27%</span></h3>
                <ChartContainer config={{ week_1_rate: { label: "Week-1", color: "var(--primary)" } }} className="h-[260px] w-full">
                  <LineChart data={data.retention} margin={{ left: 4, right: 12, top: 8 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="cohort" tickLine={false} axisLine={false} tickMargin={8} minTickGap={20} />
                    <YAxis tickFormatter={(v) => fmtPct0(v as number)} tickLine={false} axisLine={false} width={40} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Line type="monotone" dataKey="week_1_rate" stroke="var(--color-week_1_rate)" strokeWidth={2.5} dot={{ r: 3 }} />
                  </LineChart>
                </ChartContainer>
              </Card>
            </div>
          </Section>

          {/* E. Wallet — in-browser Web3 feature */}
          <Section
            title="Wallet · in-browser Web3 feature"
            aside={<span className="text-sm text-muted-foreground">a feature of the browser, not a separate product</span>}
          >
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Kpi title="Wallet penetration" value={fmtPct(data.walletKpi.wallet_mau / (data.pulse.mobile_mau + data.pulse.desktop_mau))} hint="wallet MAU ÷ browser MAU" />
              <Kpi title="Wallet MAU" value={fmtNum(data.walletKpi.wallet_mau)} hint="monthly active wallets" />
              <Kpi title="New wallets / mo" value={fmtNum(data.walletKpi.new_wallets)} hint="latest month, organic" />
              <Kpi title="Cumulative swap volume" value={fmtUsd(data.totals.swap_volume)} hint="98.5% on BSC" />
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <Card className="p-5">
                <h3 className="mb-3 text-sm font-semibold">Wallet creation funnel <span className="font-normal text-muted-foreground">· ~38% leak</span></h3>
                <ChartContainer config={{ unique_users: { label: "Users", color: "var(--chart-3)" } }} className="h-[260px] w-full">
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
                <ChartContainer config={{ volume_usd: { label: "Volume", color: "var(--chart-4)" } }} className="h-[260px] w-full">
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

          {/* E. Analysis */}
          <Section title="What to do next">
            <div className="grid gap-4 lg:grid-cols-3">
              {[
                { tone: "text-red-600", head: "🔴 Fix first", items: ["Instrument core browser features (Shield / VPN / search) — 0 events today", "Wallet creation failures (~38% after password)", "Desktop crash tracking (no signal today)"] },
                { tone: "text-amber-600", head: "🟡 Invest in", items: ["Set-default-browser activation flow", "Mobile reactivation in Indonesia / India", "Wallet adoption from active browser users"] },
                { tone: "text-emerald-600", head: "🟢 Protect", items: ["Windows retention gains (9% → 27%)", "Crash-free rate (98–99%)", "Deep engagement (Windows ~18 min sessions)"] },
              ].map((col) => (
                <Card key={col.head} className="p-5">
                  <h3 className={cn("mb-3 text-sm font-semibold", col.tone)}>{col.head}</h3>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    {col.items.map((it) => <li key={it} className="border-b pb-2 last:border-0 last:pb-0">{it}</li>)}
                  </ul>
                </Card>
              ))}
            </div>
          </Section>

          {/* Methodology */}
          <Section title="Methodology & data quality">
            <ul className="space-y-1.5 text-sm text-muted-foreground">
              <li><strong className="text-foreground">April 2026 anomaly</strong> — a bot spike inflates desktop active users and new wallets. Weekly trend excludes the contaminated weeks; monthly view flags them.</li>
              <li><strong className="text-foreground">Wallet Jan–Apr volume gap</strong> — a known tracking-pipeline gap (zeros), recovered from May.</li>
              <li><strong className="text-foreground">Browser scope</strong> — this page tracks the Herond Browser product; the Wallet is shown as an in-browser feature, not a separate product.</li>
              <li><strong className="text-foreground">Organic only</strong> — wallet metrics exclude bot traffic. All figures queried client-side from parquet via DuckDB-WASM.</li>
            </ul>
          </Section>
        </>
      )}
    </main>
  );
}
