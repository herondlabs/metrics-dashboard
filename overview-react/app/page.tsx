"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Label, Line, LineChart,
  Pie, PieChart, ReferenceArea, XAxis, YAxis,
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
const OS_COLOR: Record<Os, string> = {
  Windows: "#3373f6", macOS: "#a855f7", Android: "#16c784", iOS: "#f59e0b",
};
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
const signed = (n: number) => (n >= 0 ? "+" : "−") + fmtNum(Math.abs(n));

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
function StatusPill({ ok }: { ok: boolean }) {
  return <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
    ok ? "bg-emerald-500/15 text-emerald-600" : "bg-amber-500/15 text-amber-600")}>{ok ? "on track" : "watch"}</span>;
}
function Kpi({ title, value, delta, deltaLabel, hint, ok }: {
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

// Targets — turn raw numbers into "good / watch".
const TARGET = { crashFree: 0.995, d7: 0.1 };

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
    const os = (osSel.length ? osSel : [...OS_ALL]).slice().sort((a, b) => OS_ALL.indexOf(a) - OS_ALL.indexOf(b));
    const pivot = pivotSeries(grain === "week" ? data.weekly : data.monthly);
    const cfg: ChartConfig = {};
    for (const k of os) cfg[k] = { label: k, color: OS_COLOR[k] };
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
    const trendData = pivot.data.map((p) => {
      const o: Record<string, number | string> = { period: p.period as string };
      for (const k of os) o[k] = (p[k] as number) ?? 0;
      return o;
    });
    return {
      os, cfg, perOs, total, totalDelta: prevTotal ? total / prevTotal - 1 : 0, trendData,
      metric: grain === "week" ? "WAU" : "MAU", deltaLabel: grain === "week" ? "WoW" : "MoM",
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
              Herond Browser product health — read top to bottom: north-star, what changed, the leading indicators behind it.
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
        <p className="mt-3 text-xs text-muted-foreground">Period scopes the active-users metric, trend &amp; platform mix. Other panels use their own fixed windows (weekly flow · matured cohorts · 30-day crash · monthly downloads).</p>
      </header>

      {!data || !view ? (
        <div className="mt-8 grid gap-4 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-xl" />)}</div>
      ) : (() => {
        const eng = data.engaged;
        const engNow = eng.at(-1)?.engaged_minutes ?? 0;
        const engPrev = eng.at(-2)?.engaged_minutes ?? 0;
        const engWow = engPrev ? engNow / engPrev - 1 : 0;
        const f = data.wauFlow;
        const net = f.wau - f.wau_prev;
        const dlSum = (r?: { Android: number; iOS: number; Desktop: number }) => (r ? r.Android + r.iOS + r.Desktop : 0);
        const dlNow = data.downloads.at(-1);
        const dlTotal = dlSum(dlNow);
        const dlPrev = dlSum(data.downloads.at(-2));
        const dlMom = dlPrev ? dlTotal / dlPrev - 1 : 0;
        const dlConfig: ChartConfig = {
          Android: { label: "Android", color: "#16c784" },
          iOS: { label: "iOS", color: "#f59e0b" },
          Desktop: { label: "Desktop", color: "#3373f6" },
        };
        const retMap = new Map(data.retOs.map((r) => [r.platform, r]));
        const retRows = view.os.map((o) => {
          const r = retMap.get(o);
          const cohort = r?.cohort ?? 0;
          return { os: o, has: !!r && cohort > 0, cohort, d1: cohort ? r!.d1r / cohort : 0, d7: cohort ? r!.d7r / cohort : 0, d30: cohort ? r!.d30r / cohort : 0 };
        });
        const retSel = view.os.map((o) => retMap.get(o)).filter((r): r is NonNullable<typeof r> => !!r);
        const cohortSum = retSel.reduce((s, r) => s + r.cohort, 0);
        const totD1 = cohortSum ? retSel.reduce((s, r) => s + r.d1r, 0) / cohortSum : 0;
        const totD7 = cohortSum ? retSel.reduce((s, r) => s + r.d7r, 0) / cohortSum : 0;
        const totD30 = cohortSum ? retSel.reduce((s, r) => s + r.d30r, 0) / cohortSum : 0;
        return (
          <>
            {/* North-star band */}
            <Section title="North-star" aside={<span className="text-sm text-muted-foreground">the numbers the whole team moves</span>}>
              <div className="grid gap-4 lg:grid-cols-3">
                <Kpi title="Weekly Engaged Attention" value={`${fmtCompact(engNow / 60)} h`} delta={engWow} deltaLabel="WoW · all platforms" ok={engWow >= 0} />
                {grain === "week"
                  ? <Kpi title="Total WAU" value={fmtNum(view.total)} delta={view.totalDelta} deltaLabel="WoW" ok={view.totalDelta >= 0} />
                  : <Kpi title={`Total ${view.metric}`} value={fmtNum(view.total)} hint="monthly · MoM hidden (Apr 2026 anomaly)" />}
                <Kpi title="Weekly Habitual Users (≥3 days)" value={fmtNum(data.pulse.total_whu)} delta={data.pulse.whu_wow} deltaLabel="WoW" ok={data.pulse.whu_wow >= 0} />
              </div>
            </Section>

            {/* Growth — what changed (decomposition + trend) */}
            <Section title="Growth — what changed" aside={<span className="text-sm text-muted-foreground">WAU flow · all platforms · WoW</span>}>
              <Card className="p-5">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-2xl font-bold tabular-nums">{fmtNum(f.wau)}</span>
                  <span className="text-sm text-muted-foreground">this week</span>
                  <span className={cn("text-sm font-semibold tabular-nums", net >= 0 ? "text-emerald-600" : "text-red-600")}>{net >= 0 ? "▲" : "▼"} {fmtNum(Math.abs(net))} vs last week</span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { l: "Retained", v: f.retained, c: "text-foreground", s: "" },
                    { l: "New", v: f.new_active, c: "text-emerald-600", s: "+" },
                    { l: "Resurrected", v: f.resurrected, c: "text-emerald-600", s: "+" },
                    { l: "Churned", v: f.churned, c: "text-red-600", s: "−" },
                  ].map((x) => (
                    <div key={x.l} className="rounded-lg border p-3">
                      <div className="text-xs text-muted-foreground">{x.l}</div>
                      <div className={cn("mt-0.5 text-lg font-bold tabular-nums", x.c)}>{x.s}{fmtNum(x.v)}</div>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs text-muted-foreground">Churn ({fmtNum(f.churned)}) {f.churned > f.new_active + f.resurrected ? "outpaces" : "is below"} acquisition ({fmtNum(f.new_active + f.resurrected)} new + resurrected) → net {signed(net)}.</p>
              </Card>

              <Card className="mt-4 p-5">
                <h3 className="mb-3 text-sm font-semibold">{view.metric} trend — by platform</h3>
                <ChartContainer config={view.cfg} className="h-[280px] w-full">
                  <AreaChart data={view.trendData} margin={{ left: 4, right: 8, top: 8 }}>
                    <CartesianGrid vertical={false} />
                    {grain !== "week" && <ReferenceArea x1="2026-04" x2="2026-04" fill="#f59e0b" fillOpacity={0.12} label={{ value: "Apr anomaly", position: "insideTop", fontSize: 10, fill: "#b45309" }} />}
                    <XAxis dataKey="period" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
                    <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v) => fmtCompact(v as number)} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <ChartLegend content={<ChartLegendContent />} />
                    {view.os.map((p) => (
                      <Area key={p} type="monotone" dataKey={p} stackId="1" stroke={`var(--color-${p})`} fill={`var(--color-${p})`} fillOpacity={0.25} strokeWidth={2} />
                    ))}
                  </AreaChart>
                </ChartContainer>
                <p className="mt-2 text-xs text-muted-foreground">{grain === "week" ? "Recent weeks; the Mar–Apr 2026 bot-spike weeks are excluded." : "⚠ April 2026 desktop is inflated by a tracking anomaly."}</p>
              </Card>
            </Section>

            {/* Leading indicators */}
            <Section title="Leading indicators" aside={<span className="text-sm text-muted-foreground">predict future WAU</span>}>
              <div className="grid grid-cols-2 gap-4">
                <Kpi title="New users / week" value={fmtNum(data.newUsers.new_cur)} delta={data.newUsers.new_wow} deltaLabel="WoW" ok={data.newUsers.new_wow >= 0} />
                <Kpi title="Stickiness (DAU/WAU)" value={fmtPct(data.pulse.stickiness)} hint="depth of weekly use" />
              </div>
              <Card className="mt-4 p-5">
                <h3 className="mb-3 text-sm font-semibold">Retention by platform <span className="font-normal text-muted-foreground">· matured cohorts (30–60d) · D1 / D7 / D30</span></h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
                        <th className="py-2 font-medium">Platform</th>
                        <th className="py-2 text-right font-medium">Cohort</th>
                        <th className="py-2 text-right font-medium">D1</th>
                        <th className="py-2 text-right font-medium">D7</th>
                        <th className="py-2 text-right font-medium">D30</th>
                      </tr>
                    </thead>
                    <tbody>
                      {retRows.map((r) => (
                        <tr key={r.os} className="border-b last:border-0">
                          <td className="py-2"><span className="flex items-center gap-2"><OsIcon os={r.os} className="size-3.5" />{r.os}</span></td>
                          <td className="py-2 text-right tabular-nums text-muted-foreground">{r.has ? fmtNum(r.cohort) : "—"}</td>
                          <td className="py-2 text-right tabular-nums">{r.has ? fmtPct(r.d1) : "—"}</td>
                          <td className={cn("py-2 text-right font-medium tabular-nums", r.has ? (r.d7 >= TARGET.d7 ? "text-emerald-600" : "text-amber-600") : "")}>{r.has ? fmtPct(r.d7) : "—"}</td>
                          <td className="py-2 text-right tabular-nums">{r.has ? fmtPct(r.d30) : "—"}</td>
                        </tr>
                      ))}
                      <tr className="border-t-2 font-semibold">
                        <td className="py-2">Total · {view.os.length}/4</td>
                        <td className="py-2 text-right tabular-nums">{fmtNum(cohortSum)}</td>
                        <td className="py-2 text-right tabular-nums">{fmtPct(totD1)}</td>
                        <td className={cn("py-2 text-right tabular-nums", totD7 >= TARGET.d7 ? "text-emerald-600" : "text-amber-600")}>{fmtPct(totD7)}</td>
                        <td className="py-2 text-right tabular-nums">{fmtPct(totD30)}</td>
                      </tr>
                      <tr className="text-muted-foreground">
                        <td className="py-2">Industry avg (mobile apps)*</td>
                        <td className="py-2 text-right">—</td>
                        <td className="py-2 text-right tabular-nums">~25%</td>
                        <td className="py-2 text-right tabular-nums">~11%</td>
                        <td className="py-2 text-right tabular-nums">~6%</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">D7 target ≥ {fmtPct0(TARGET.d7)}. *Per-browser retention (Brave / Edge / Chrome / Firefox) is not publicly available, so we benchmark against general mobile-app retention. macOS cohort is tiny (~84) — read with caution.</p>
              </Card>
            </Section>

            {/* Downloads & acquisition */}
            <Section title="Downloads &amp; acquisition" aside={<span className="text-sm text-muted-foreground">monthly installs · all platforms</span>}>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Kpi title="Downloads / month" value={fmtNum(dlTotal)} delta={dlMom} deltaLabel="MoM" ok={dlMom >= 0} />
                <Kpi title="Android" value={fmtNum(dlNow?.Android ?? 0)} hint="latest month" />
                <Kpi title="iOS" value={fmtNum(dlNow?.iOS ?? 0)} hint="latest month" />
                <Kpi title="Desktop" value={fmtNum(dlNow?.Desktop ?? 0)} hint="Win + macOS" />
              </div>
              <Card className="mt-4 p-5">
                <h3 className="mb-3 text-sm font-semibold">Monthly downloads by platform</h3>
                <ChartContainer config={dlConfig} className="h-[260px] w-full">
                  <BarChart data={data.downloads} margin={{ left: 4, right: 8, top: 8 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="period" tickLine={false} axisLine={false} tickMargin={8} minTickGap={20} />
                    <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v) => fmtCompact(v as number)} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <ChartLegend content={<ChartLegendContent />} />
                    <Bar dataKey="Android" stackId="d" fill="var(--color-Android)" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="iOS" stackId="d" fill="var(--color-iOS)" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="Desktop" stackId="d" fill="var(--color-Desktop)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ChartContainer>
                <p className="mt-2 text-xs text-muted-foreground">Acquisition is mobile-led (Android ≫ iOS, desktop small) and cooling off the Feb peak (~83K → ~41K/mo). Downloads feed the &ldquo;new users&rdquo; leading indicator above.</p>
              </Card>
            </Section>

            {/* Stability */}
            <Section title="Stability · crash-free &amp; crash rate" aside={<span className="text-sm text-muted-foreground">mobile · 30-day · from app_exception</span>}>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {view.os.map((o) => {
                  const m = o === "Android" ? { cf: data.crash.android_cf, cu: data.crash.android_crashed, ce: data.crash.android_events }
                    : o === "iOS" ? { cf: data.crash.ios_cf, cu: data.crash.ios_crashed, ce: data.crash.ios_events } : null;
                  return (
                    <Card key={o} className="gap-0 p-5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground"><OsIcon os={o} className="size-3.5" />{o}</span>
                        {m && <StatusPill ok={m.cf >= TARGET.crashFree} />}
                      </div>
                      {m ? (
                        <>
                          <div className="mt-1.5 text-3xl font-bold tracking-tight tabular-nums">{fmtPct(m.cf)}</div>
                          <div className={cn("mt-1.5 text-sm font-medium", m.cf >= TARGET.crashFree ? "text-emerald-600" : "text-amber-600")}>crash rate {fmtPct(1 - m.cf)}</div>
                          <div className="mt-1 text-xs text-muted-foreground tabular-nums">{fmtNum(m.cu)} users · {fmtNum(m.ce)} events</div>
                        </>
                      ) : (
                        <><div className="mt-1.5 text-2xl font-semibold text-muted-foreground">—</div><div className="mt-1.5 text-sm text-muted-foreground">desktop crash not tracked yet</div></>
                      )}
                    </Card>
                  );
                })}
              </div>
              {data.crashVersion && (
                <div className="mt-4 rounded-lg border-l-[3px] border-l-amber-500 bg-amber-500/10 px-4 py-3">
                  <p className="text-sm"><span className="font-bold">⚠ Watch this release.</span> v{data.crashVersion.app_version} is only {fmtPct(data.crashVersion.cf)} crash-free — {fmtNum(data.crashVersion.cu)} of {fmtNum(data.crashVersion.au)} users crashed ({fmtNum(data.crashVersion.ce)} events), far below the ~99% of other builds.</p>
                </div>
              )}
              <p className="mt-2 text-xs text-muted-foreground"><code>app_exception</code> gives the rate &amp; version, not the stack trace — root-cause needs Crashlytics export. Desktop has no crash signal yet.</p>
            </Section>

            {/* Market quality */}
            <Section title="Market quality" aside={<span className="text-sm text-muted-foreground">top mobile markets · WoW WAU</span>}>
              <Card className="p-5">
                <div className="flex flex-col">
                  {data.markets.map((m, i) => (
                    <div key={m.country} className={cn("flex items-center gap-3 py-2.5", i > 0 && "border-t")}>
                      <span className="w-28 shrink-0 text-sm font-medium">{m.country}</span>
                      <div className="flex-1">
                        <div className="h-2 rounded-full bg-muted">
                          <div className="h-2 rounded-full bg-primary" style={{ width: `${(m.wau / data.markets[0].wau) * 100}%` }} />
                        </div>
                      </div>
                      <span className="w-16 shrink-0 text-right text-sm tabular-nums">{fmtCompact(m.wau)}</span>
                      <span className={cn("w-16 shrink-0 text-right text-sm font-semibold tabular-nums", m.wow >= 0 ? "text-emerald-600" : "text-red-600")}>{m.wow >= 0 ? "▲" : "▼"}{fmtPct(Math.abs(m.wow))}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs text-muted-foreground">Every top market is flat-to-shrinking WoW — reach is concentrated (Indonesia + India ≈ 40%) but not growing; a reactivation lever, not just acquisition.</p>
              </Card>
            </Section>

            {/* Wallet — in-browser feature */}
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

            {/* Platform mix (detail) */}
            <Section title={`Platform mix · ${view.metric}`} aside={<span className="text-sm text-muted-foreground">{view.os.join(" · ")}</span>}>
              <div className="grid gap-4 lg:grid-cols-3">
                <Card className="p-5">
                  <h3 className="text-sm font-semibold">Total &amp; mix</h3>
                  <ChartContainer config={view.cfg} className="mx-auto aspect-square max-h-[210px] w-full">
                    <PieChart>
                      <ChartTooltip cursor={false} content={<ChartTooltipContent nameKey="os" />} />
                      <Pie data={view.perOs} dataKey="value" nameKey="os" innerRadius={58} strokeWidth={3}>
                        {view.perOs.map((d) => <Cell key={d.os} fill={d.fill} />)}
                        <Label content={({ viewBox }) => viewBox && "cx" in viewBox ? (
                          <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                            <tspan x={viewBox.cx} y={viewBox.cy} className="fill-foreground text-2xl font-bold">{fmtNum(view.total)}</tspan>
                            <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 20} className="fill-muted-foreground text-xs">{view.metric}</tspan>
                          </text>
                        ) : null} />
                      </Pie>
                    </PieChart>
                  </ChartContainer>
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

            {/* Actions */}
            <Section title="What to do next">
              <div className="grid gap-4 lg:grid-cols-3">
                {[
                  { tone: "text-red-600", head: "🔴 Fix first", items: ["Instrument core browser features (Shield / set-default) — 0 events today", "Wallet creation failures (~38% after password)", "Churn > acquisition — plug the leak before buying more installs"] },
                  { tone: "text-amber-600", head: "🟡 Invest in", items: ["Reactivation in Indonesia / India (markets flat-to-shrinking)", "Set-default-browser activation flow", "Watch release v2.6.6 (91.3% crash-free)"] },
                  { tone: "text-emerald-600", head: "🟢 Protect", items: ["Windows retention gains (9% → 27%)", "Crash-free rate (98–99%)", "Resurrection engine (4.2K/wk return)"] },
                ].map((col) => (
                  <Card key={col.head} className="p-5">
                    <h3 className={cn("mb-3 text-sm font-semibold", col.tone)}>{col.head}</h3>
                    <ul className="space-y-2 text-sm text-muted-foreground">{col.items.map((it) => <li key={it} className="border-b pb-2 last:border-0 last:pb-0">{it}</li>)}</ul>
                  </Card>
                ))}
              </div>
            </Section>

            {/* Methodology */}
            <Section title="Methodology & data quality">
              <ul className="space-y-1.5 text-sm text-muted-foreground">
                <li><strong className="text-foreground">North-star</strong> — Weekly Engaged Attention sums <code>engagement_time_msec</code> across all platforms (desktop + mobile) — a real measured signal (not the estimated desktop session count). A full company NSM additionally needs ad-revenue events to express it in $.</li>
                <li><strong className="text-foreground">WAU flow</strong> — new = first-seen in 10 weeks; resurrected = returned after ≥1 week away; computed per-user across consecutive weeks. All platforms, WoW.</li>
                <li><strong className="text-foreground">Consistent metric</strong> — active users = WAU (Week) / MAU (Month, 12-mo); deltas WoW / MoM. Platform filter scopes the trend &amp; platform mix.</li>
                <li><strong className="text-foreground">Crash-free</strong> — Android/iOS from <code>app_exception</code>; desktop untracked. April 2026 bot spike excluded from weekly views, flagged in monthly.</li>
                <li><strong className="text-foreground">Browser scope</strong> — Wallet is an in-browser feature. Organic only; queried client-side from parquet via DuckDB-WASM.</li>
              </ul>
            </Section>
          </>
        );
      })()}
    </main>
  );
}
