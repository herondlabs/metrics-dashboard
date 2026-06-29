"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Label, Line, LineChart,
  Pie, PieChart, XAxis, YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { SiAndroid, SiApple } from "@icons-pack/react-simple-icons";
import { cn } from "@/lib/utils";
import { loadOverview, pivotSeries, type Overview } from "@/lib/data";

type Grain = "week" | "month" | "all";
const OS_ALL = ["Windows", "macOS", "Android", "iOS"] as const;
type Os = (typeof OS_ALL)[number];
// Four distinct hues so the donut/legend are easy to tell apart.
const OS_COLOR: Record<Os, string> = {
  Windows: "#3373f6", macOS: "#a855f7", Android: "#16c784", iOS: "#f59e0b",
};
// Official Microsoft 4-square logo, self-hosted (not in simple-icons for trademark
// reasons). Keeps its brand colors regardless of the chip tint.
function MicrosoftIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 23 23" {...props}>
      <path fill="#f25022" d="M1 1h10v10H1z" />
      <path fill="#7fba00" d="M12 1h10v10H12z" />
      <path fill="#00a4ef" d="M1 12h10v10H1z" />
      <path fill="#ffb900" d="M12 12h10v10H12z" />
    </svg>
  );
}
// Windows: Microsoft logo. macOS & iOS: Apple logo. Android: Android logo.
const OS_ICON: Record<Os, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
  Windows: MicrosoftIcon, macOS: SiApple, Android: SiAndroid, iOS: SiApple,
};

function OsIcon({ os, className }: { os: Os; className?: string }) {
  const Icon = OS_ICON[os];
  return <Icon className={cn("size-4", className)} aria-hidden />;
}

const nf = new Intl.NumberFormat("en-US");
const cf = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const fmtNum = (n: number) => nf.format(Math.round(n));
const fmtCompact = (n: number) => cf.format(n);
const fmtUsd = (n: number) => "$" + cf.format(n);
const fmtPct = (n: number) => (n * 100).toFixed(1) + "%";
const fmtPct0 = (n: number) => Math.round(n * 100) + "%";

function Delta({ value, label }: { value: number; label: string }) {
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

function Kpi({ title, value, delta, deltaLabel, hint }: {
  title: string; value: string; delta?: number; deltaLabel?: string; hint?: string;
}) {
  return (
    <Card className="gap-0 p-5">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{title}</div>
      <div className="mt-1.5 text-3xl font-bold tracking-tight tabular-nums">{value}</div>
      {delta !== undefined ? <div className="mt-1.5"><Delta value={delta} label={deltaLabel ?? ""} /></div>
        : hint ? <div className="mt-1.5 text-sm text-muted-foreground">{hint}</div> : null}
    </Card>
  );
}

const TONE: Record<string, string> = {
  bad: "border-l-red-500 bg-red-500/8", warn: "border-l-amber-500 bg-amber-500/10",
  good: "border-l-emerald-500 bg-emerald-500/10", info: "border-l-primary bg-primary/8",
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
  const [osSel, setOsSel] = useState<Os[]>([...OS_ALL]);

  useEffect(() => {
    loadOverview().then(setData).catch((e) => setError(String(e?.message ?? e)));
  }, []);

  const view = useMemo(() => {
    if (!data) return null;
    const os = (osSel.length ? osSel : [...OS_ALL]).slice().sort(
      (a, b) => OS_ALL.indexOf(a) - OS_ALL.indexOf(b),
    );
    const pivot = pivotSeries(grain === "week" ? data.weekly : data.monthly);
    const cfg: ChartConfig = {};
    for (const k of os) cfg[k] = { label: k, color: OS_COLOR[k] };

    // last two points where every selected OS has a value (handles ragged month edge)
    const complete = pivot.data.filter((p) => os.every((k) => typeof p[k] === "number"));
    const last = complete.at(-1) ?? {};
    const prev = complete.at(-2);
    const perOs = os.map((k) => {
      const value = Number((last as Record<string, number>)[k] ?? 0);
      const prevVal = Number((prev as Record<string, number> | undefined)?.[k] ?? 0);
      return { os: k, value, prevVal, wow: prevVal ? value / prevVal - 1 : 0, fill: `var(--color-${k})` };
    });
    const total = perOs.reduce((s, d) => s + d.value, 0);
    const prevTotal = perOs.reduce((s, d) => s + d.prevVal, 0);
    const totalDelta = prevTotal ? total / prevTotal - 1 : 0;
    const sorted = [...perOs].sort((a, b) => a.wow - b.wow);
    const trendData = pivot.data.map((p) => {
      const o: Record<string, number | string> = { period: p.period as string };
      for (const k of os) o[k] = (p[k] as number) ?? 0;
      return o;
    });
    return {
      os, cfg, perOs, total, totalDelta, trendData,
      metric: grain === "week" ? "WAU" : "MAU",
      deltaLabel: grain === "week" ? "WoW" : "MoM",
      drag: sorted[0], lead: sorted[sorted.length - 1],
    };
  }, [data, grain, osSel]);

  if (error) {
    return <main className="mx-auto max-w-2xl p-10"><Card className="p-6"><h1 className="font-semibold text-red-600">Failed to load data</h1><p className="mt-2 text-sm text-muted-foreground">{error}</p></Card></main>;
  }

  return (
    <main className="mx-auto max-w-[1180px] px-6 pb-24">
      <header className="border-b py-8">
        <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
          <span className="h-0.5 w-5 rounded bg-primary" /> Herond Analytics · Internal
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Browser Pulse</h1>
            <p className="mt-2 max-w-[58ch] text-muted-foreground">
              Herond Browser product health. Pick platforms and a period — every figure below re-scopes to your selection.
            </p>
          </div>
          {data && <Badge variant="secondary" className="gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />as of {data.pulse.data_as_of}</Badge>}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-3">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Platform</span>
            <ToggleGroup type="multiple" value={osSel} onValueChange={(v) => setOsSel(v.length ? (v as Os[]) : [...OS_ALL])} variant="outline" size="sm">
              {OS_ALL.map((o) => <ToggleGroupItem key={o} value={o} className="gap-1.5 px-3"><OsIcon os={o} />{o}</ToggleGroupItem>)}
            </ToggleGroup>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Period</span>
            <ToggleGroup type="single" value={grain} onValueChange={(v) => v && setGrain(v as Grain)} variant="outline" size="sm">
              <ToggleGroupItem value="week" className="px-3">Week</ToggleGroupItem>
              <ToggleGroupItem value="month" className="px-3">Month</ToggleGroupItem>
              <ToggleGroupItem value="all" className="px-3">12 mo</ToggleGroupItem>
            </ToggleGroup>
          </div>
        </div>
      </header>

      {!data || !view ? (
        <div className="mt-8 grid gap-4 lg:grid-cols-3"><Skeleton className="h-72 rounded-xl lg:col-span-1" /><Skeleton className="h-72 rounded-xl lg:col-span-2" /></div>
      ) : (
        <>
          {/* Active users — donut total + per-OS breakdown */}
          <Section
            title={`Active users · ${view.metric}`}
            aside={<span className="text-sm text-muted-foreground">{view.metric === "WAU" ? "weekly active, rolling 7-day" : "monthly active"} · {view.os.join(" · ")}</span>}
          >
            <div className="grid gap-4 lg:grid-cols-3">
              <Card className="p-5">
                <h3 className="text-sm font-semibold">Total &amp; platform mix</h3>
                <ChartContainer config={view.cfg} className="mx-auto aspect-square max-h-[230px] w-full">
                  <PieChart>
                    <ChartTooltip cursor={false} content={<ChartTooltipContent nameKey="os" />} />
                    <Pie data={view.perOs} dataKey="value" nameKey="os" innerRadius={62} strokeWidth={3}>
                      {view.perOs.map((d) => <Cell key={d.os} fill={d.fill} />)}
                      <Label content={({ viewBox }) =>
                        viewBox && "cx" in viewBox ? (
                          <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                            <tspan x={viewBox.cx} y={viewBox.cy} className="fill-foreground text-3xl font-bold">{fmtNum(view.total)}</tspan>
                            <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 22} className="fill-muted-foreground text-xs">Total {view.metric}</tspan>
                          </text>
                        ) : null
                      } />
                    </Pie>
                  </PieChart>
                </ChartContainer>
                <div className="mt-1 text-center"><Delta value={view.totalDelta} label={`${view.deltaLabel} · ${view.os.length}/4 platforms`} /></div>
              </Card>

              <div className="grid grid-cols-2 gap-4 lg:col-span-2">
                {view.perOs.map((d) => (
                  <Card key={d.os} className="gap-0 p-5">
                    <div className="flex items-center gap-2">
                      <span className="grid size-6 place-items-center rounded-md" style={{ background: `${d.fill}1f`, color: d.fill }}><OsIcon os={d.os} /></span>
                      <span className="text-sm font-semibold">{d.os}</span>
                      <span className="ml-auto text-xs text-muted-foreground tabular-nums">{((d.value / view.total) * 100).toFixed(1)}%</span>
                    </div>
                    <div className="mt-2 text-2xl font-bold tracking-tight tabular-nums">{fmtNum(d.value)}</div>
                    <div className="mt-1"><Delta value={d.wow} label={view.deltaLabel} /></div>
                  </Card>
                ))}
              </div>
            </div>
          </Section>

          {/* Habit & acquisition context (all platforms) */}
          <Section title="Habit & acquisition" aside={<span className="text-sm text-muted-foreground">all platforms</span>}>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Kpi title="Weekly habitual users" value={fmtNum(data.pulse.total_whu)} delta={data.pulse.whu_wow} deltaLabel="WoW" />
              <Kpi title="New users / week" value={fmtNum(data.newUsers.new_cur)} delta={data.newUsers.new_wow} deltaLabel="WoW" />
              <Kpi title="Total DAU" value={fmtNum(data.pulse.total_dau)} hint="most recent day" />
              <Kpi title="Stickiness (DAU/WAU)" value={fmtPct(data.pulse.stickiness)} hint="depth of weekly use" />
            </div>
          </Section>

          {/* Stability — crash-free %, crash rate, notable version */}
          <Section title="Stability · crash-free &amp; crash rate" aside={<span className="text-sm text-muted-foreground">mobile · 30-day · from app_exception</span>}>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {view.os.map((o) => {
                const m = o === "Android"
                  ? { cf: data.crash.android_cf, cu: data.crash.android_crashed, ce: data.crash.android_events }
                  : o === "iOS"
                    ? { cf: data.crash.ios_cf, cu: data.crash.ios_crashed, ce: data.crash.ios_events }
                    : null;
                return (
                  <Card key={o} className="gap-0 p-5">
                    <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground"><OsIcon os={o} className="size-3.5" />{o}</div>
                    {m ? (
                      <>
                        <div className="mt-1.5 text-3xl font-bold tracking-tight tabular-nums">{fmtPct(m.cf)}</div>
                        <div className={cn("mt-1.5 text-sm font-medium", m.cf >= 0.995 ? "text-emerald-600" : "text-amber-600")}>
                          crash rate {fmtPct(1 - m.cf)}{m.cf >= 0.995 ? "" : " · below 99.5% target"}
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground tabular-nums">{fmtNum(m.cu)} users · {fmtNum(m.ce)} events</div>
                      </>
                    ) : (
                      <>
                        <div className="mt-1.5 text-2xl font-semibold text-muted-foreground">—</div>
                        <div className="mt-1.5 text-sm text-muted-foreground">desktop crash not tracked yet</div>
                      </>
                    )}
                  </Card>
                );
              })}
            </div>
            {data.crashVersion && (
              <div className="mt-4 rounded-lg border-l-[3px] border-l-amber-500 bg-amber-500/10 px-4 py-3">
                <p className="text-sm">
                  <span className="font-bold">⚠ Watch this release.</span> v{data.crashVersion.app_version} is only {fmtPct(data.crashVersion.cf)} crash-free —{" "}
                  {fmtNum(data.crashVersion.cu)} of {fmtNum(data.crashVersion.au)} users crashed ({fmtNum(data.crashVersion.ce)} events), far below the ~99% of other builds.
                </p>
              </div>
            )}
            <p className="mt-2 text-xs text-muted-foreground">
              <code>app_exception</code> (GA4) gives the <strong>rate</strong> and the <strong>app version</strong> — not the stack trace or crash location. Root-cause needs Firebase Crashlytics → BigQuery export (not enabled). Desktop (Windows / macOS) has no crash signal yet.
            </p>
          </Section>

          {/* Trend */}
          <Section
            title={`Trend — ${view.metric} by platform`}
            aside={<span className="text-sm text-muted-foreground">{grain === "week" ? "weekly (recent clean weeks)" : "monthly"}</span>}
          >
            <Card className="p-5">
              <ChartContainer config={view.cfg} className="h-[300px] w-full">
                <AreaChart data={view.trendData} margin={{ left: 4, right: 8, top: 8 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="period" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
                  <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v) => fmtCompact(v as number)} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  {view.os.map((p) => (
                    <Area key={p} type="monotone" dataKey={p} stackId="1"
                      stroke={`var(--color-${p})`} fill={`var(--color-${p})`} fillOpacity={0.25} strokeWidth={2} />
                  ))}
                </AreaChart>
              </ChartContainer>
              <p className="mt-2 text-xs text-muted-foreground">
                {grain === "week"
                  ? "Recent weeks; the Mar–Apr 2026 bot-spike weeks are excluded (see methodology)."
                  : "⚠ April 2026 desktop is inflated by a tracking anomaly — read the desktop lines with suspicion."}
              </p>
            </Card>
          </Section>

          {/* Reach & retention */}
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

          {/* Wallet — in-browser Web3 feature */}
          <Section title="Wallet · in-browser Web3 feature" aside={<span className="text-sm text-muted-foreground">a feature of the browser, not a separate product</span>}>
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

          {/* Actions */}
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
              <li><strong className="text-foreground">Consistent metric</strong> — the active-users figure is WAU in Week mode and MAU in Month / 12-month mode; deltas follow (WoW / MoM). Platform filter scopes the donut, per-OS cards and trend.</li>
              <li><strong className="text-foreground">Crash-free</strong> — Android &amp; iOS come from <code>app_exception</code>; desktop (Windows / macOS) has no crash signal yet.</li>
              <li><strong className="text-foreground">April 2026 anomaly</strong> — a bot spike inflates desktop active users; the weekly trend excludes those weeks, the monthly view flags them.</li>
              <li><strong className="text-foreground">Browser scope</strong> — this page tracks the Herond Browser product; the Wallet is an in-browser feature. Organic only; queried client-side from parquet via DuckDB-WASM.</li>
            </ul>
          </Section>
        </>
      )}
    </main>
  );
}
