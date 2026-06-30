"use client";

import { useMemo, useState } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Label, Line, LineChart,
  Pie, PieChart, XAxis, YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { SiAndroid, SiApple } from "@icons-pack/react-simple-icons";
import { cn } from "@/lib/utils";
import { pivotSeries } from "@/lib/data";
import { useOverview } from "@/lib/use-overview";
import { Delta, ErrorCard, fmtCompact, fmtNum, fmtPct, fmtPct0, Kpi, Section, StatusPill } from "@/components/dash";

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

const TARGET = { crashFree: 0.995, d7: 0.1 };

export default function Page() {
  const { data, error } = useOverview();
  const [grain, setGrain] = useState<Grain>("week");
  const [osSel, setOsSel] = useState<Os[]>([...OS_ALL]);

  const view = useMemo(() => {
    if (!data) return null;
    const os = (osSel.length ? osSel : [...OS_ALL]).slice().sort((a, b) => OS_ALL.indexOf(a) - OS_ALL.indexOf(b));
    const rawPivot = pivotSeries(grain === "week" ? data.weekly : data.monthly);
    // Month mode: drop the April-2026 anomaly month so deltas (vs March) and the
    // trend are clean — the spike was desktop-only and would otherwise dominate.
    const pivot = grain === "week" ? rawPivot
      : { data: rawPivot.data.filter((p) => p.period !== "2026-04"), platforms: rawPivot.platforms };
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
    const totalSeries = trendData.map((p) => ({ period: p.period as string, total: os.reduce((s, k) => s + (Number(p[k]) || 0), 0) }));
    return {
      os, cfg, perOs, total, totalDelta: prevTotal ? total / prevTotal - 1 : 0, trendData, totalSeries,
      metric: grain === "week" ? "WAU" : "MAU", deltaLabel: grain === "week" ? "WoW" : "MoM",
    };
  }, [data, grain, osSel]);

  if (error) return <ErrorCard error={error} />;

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
        <p className="mt-3 text-xs text-muted-foreground">Switching to Month re-scopes active users, engaged attention, habitual users, new users, markets &amp; the trend to monthly. MoM deltas compare the last complete month against the prior clean month — the April-2026 bot-spike month is skipped so the change isn&apos;t distorted. Retention cohorts, crash (30-day) and downloads are window-based.</p>
      </header>

      {!data || !view ? (
        <div className="mt-8 grid gap-4 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-xl" />)}</div>
      ) : (() => {
        const isMonth = grain !== "week";
        // Month mode: April-2026 is excluded from comparisons (desktop bot anomaly),
        // so the MoM deltas below are vs the prior clean month (≈ March).
        const eng = isMonth ? data.engagedMonthly.filter((p) => p.period !== "2026-04") : data.engaged;
        const engNow = eng.at(-1)?.engaged_minutes ?? 0;
        const engPrev = eng.at(-2)?.engaged_minutes ?? 0;
        const engWow = engPrev ? engNow / engPrev - 1 : 0;
        const habitValue = isMonth ? data.mhu.mhu : data.pulse.total_whu;
        const habitDelta = isMonth ? (data.mhu.mhu_base ? data.mhu.mhu / data.mhu.mhu_base - 1 : 0) : data.pulse.whu_wow;
        const habitTitle = isMonth ? "Monthly Habitual Users (≥10 days)" : "Weekly Habitual Users (≥3 days)";
        const newUsersValue = isMonth ? data.newUsersMonthly.new_cur : data.newUsers.new_cur;
        const newUsersDelta = isMonth ? (data.newUsersMonthly.new_base ? data.newUsersMonthly.new_cur / data.newUsersMonthly.new_base - 1 : 0) : data.newUsers.new_wow;
        const periodLabel = isMonth ? "MoM" : "WoW";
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
        const mq = isMonth
          ? data.marketsMonthly.map((m) => ({ country: m.country, value: m.mau, wow: m.mom as number | null }))
          : data.markets.map((m) => ({ country: m.country, value: m.wau, wow: m.wow as number | null }));
        const mqMax = mq[0]?.value ?? 1;
        return (
          <>
            {/* North-star band */}
            <Section title="North-star" aside={<span className="text-sm text-muted-foreground">the numbers the whole team moves</span>}>
              <div className="grid gap-4 lg:grid-cols-3">
                <Card className="gap-0 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{isMonth ? "Monthly" : "Weekly"} Engaged Attention</span>
                    <StatusPill ok={engWow >= 0} />
                  </div>
                  <div className="mt-1.5 text-3xl font-bold tracking-tight tabular-nums">{fmtCompact(engNow / 60)} h</div>
                  <div className="mt-1.5"><Delta value={engWow} label={`${periodLabel} · all platforms`} /></div>
                  <ChartContainer config={{ engaged_minutes: { label: "Engaged min", color: "var(--primary)" } }} className="mt-2 h-12 w-full">
                    <LineChart data={eng} margin={{ top: 2, bottom: 2, left: 0, right: 0 }}>
                      <Line type="monotone" dataKey="engaged_minutes" stroke="var(--color-engaged_minutes)" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ChartContainer>
                </Card>
                <Card className="gap-0 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Total {view.metric}</span>
                    <StatusPill ok={view.totalDelta >= 0} />
                  </div>
                  <div className="mt-1.5 text-3xl font-bold tracking-tight tabular-nums">{fmtNum(view.total)}</div>
                  <div className="mt-1.5"><Delta value={view.totalDelta} label={periodLabel} /></div>
                  <ChartContainer config={{ total: { label: view.metric, color: "var(--primary)" } }} className="mt-2 h-12 w-full">
                    <LineChart data={view.totalSeries} margin={{ top: 2, bottom: 2, left: 0, right: 0 }}>
                      <Line type="monotone" dataKey="total" stroke="var(--color-total)" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ChartContainer>
                </Card>
                <Kpi title={habitTitle} value={fmtNum(habitValue)} delta={habitDelta} deltaLabel={periodLabel} ok={habitDelta >= 0} />
              </div>
            </Section>

            {/* Growth — what changed (decomposition + trend) */}
            <Section title="Growth — what changed" aside={<span className="text-sm text-muted-foreground">{isMonth ? "monthly active users" : "WAU flow · all platforms · WoW"}</span>}>
              {isMonth ? (
                <Card className="p-5">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-2xl font-bold tabular-nums">{fmtNum(view.total)}</span>
                    <span className="text-sm text-muted-foreground">{view.metric} this month</span>
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">The per-user flow (new / resurrected / churned) is a <strong>weekly</strong> diagnostic — a monthly comparison is distorted because the prior month is the April-2026 bot-spike anomaly. Switch to <strong>Week</strong> for the decomposition; the monthly trend is below.</p>
                </Card>
              ) : (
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
                  <p className="mt-3 text-xs text-muted-foreground">Churn ({fmtNum(f.churned)}) {f.churned > f.new_active + f.resurrected ? "outpaces" : "is below"} acquisition ({fmtNum(f.new_active + f.resurrected)} new + resurrected) → net {net >= 0 ? "+" : "−"}{fmtNum(Math.abs(net))}.</p>
                </Card>
              )}

              <Card className="mt-4 p-5">
                <h3 className="mb-3 text-sm font-semibold">{view.metric} trend — by platform</h3>
                <ChartContainer config={view.cfg} className="h-[280px] w-full">
                  <AreaChart data={view.trendData} margin={{ left: 4, right: 8, top: 8 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="period" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
                    <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v) => fmtCompact(v as number)} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <ChartLegend content={<ChartLegendContent />} />
                    {view.os.map((p) => (
                      <Area key={p} type="monotone" dataKey={p} stackId="1" stroke={`var(--color-${p})`} fill={`var(--color-${p})`} fillOpacity={0.25} strokeWidth={2} />
                    ))}
                  </AreaChart>
                </ChartContainer>
                <p className="mt-2 text-xs text-muted-foreground">{grain === "week" ? "Recent weeks; the Mar–Apr 2026 bot-spike weeks are excluded." : "Monthly; the April-2026 anomaly month is excluded so the trend & MoM stay clean."}</p>
              </Card>
            </Section>

            {/* Platform mix (detail) — sits right under the headline trend so the total decomposes into its OS parts */}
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

            {/* Leading indicators */}
            <Section title="Leading indicators" aside={<span className="text-sm text-muted-foreground">predict future WAU</span>}>
              <div className="grid grid-cols-2 gap-4">
                <Kpi title={isMonth ? "New users / month" : "New users / week"} value={fmtNum(newUsersValue)} delta={newUsersDelta} deltaLabel={periodLabel} ok={newUsersDelta >= 0} />
                <Kpi title="Stickiness (DAU/WAU)" value={fmtPct(data.pulse.stickiness)} hint="depth of weekly use" />
              </div>
              <Card className="mt-4 p-5">
                <h3 className="mb-3 text-sm font-semibold">Retention by platform <span className="font-normal text-muted-foreground">· matured cohorts (30–60d) · D1 / D7 / D30</span></h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Platform</TableHead>
                      <TableHead className="text-right">Cohort</TableHead>
                      <TableHead className="text-right">D1</TableHead>
                      <TableHead className="text-right">D7</TableHead>
                      <TableHead className="text-right">D30</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {retRows.map((r) => (
                      <TableRow key={r.os}>
                        <TableCell><span className="flex items-center gap-2"><OsIcon os={r.os} className="size-3.5" />{r.os}</span></TableCell>
                        <TableCell className="text-right tabular-nums text-muted-foreground">{r.has ? fmtNum(r.cohort) : "—"}</TableCell>
                        <TableCell className="text-right tabular-nums">{r.has ? fmtPct(r.d1) : "—"}</TableCell>
                        <TableCell className={cn("text-right font-medium tabular-nums", r.has && (r.d7 >= TARGET.d7 ? "text-emerald-600" : "text-amber-600"))}>{r.has ? fmtPct(r.d7) : "—"}</TableCell>
                        <TableCell className="text-right tabular-nums">{r.has ? fmtPct(r.d30) : "—"}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="border-t-2 font-semibold hover:bg-transparent">
                      <TableCell>Total · {view.os.length}/4</TableCell>
                      <TableCell className="text-right tabular-nums">{fmtNum(cohortSum)}</TableCell>
                      <TableCell className="text-right tabular-nums">{fmtPct(totD1)}</TableCell>
                      <TableCell className={cn("text-right tabular-nums", totD7 >= TARGET.d7 ? "text-emerald-600" : "text-amber-600")}>{fmtPct(totD7)}</TableCell>
                      <TableCell className="text-right tabular-nums">{fmtPct(totD30)}</TableCell>
                    </TableRow>
                    <TableRow className="text-muted-foreground hover:bg-transparent">
                      <TableCell>Industry avg (mobile apps)*</TableCell>
                      <TableCell className="text-right">—</TableCell>
                      <TableCell className="text-right tabular-nums">~25%</TableCell>
                      <TableCell className="text-right tabular-nums">~11%</TableCell>
                      <TableCell className="text-right tabular-nums">~6%</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
                <p className="mt-3 text-xs text-muted-foreground">D7 target ≥ {fmtPct0(TARGET.d7)}. Per-browser retention (Brave / Chrome / Edge / Firefox) isn&rsquo;t public — benchmarked vs general mobile-app retention. macOS cohort is tiny (~84).</p>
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
              <Card className="mt-4 p-5">
                <h3 className="mb-3 text-sm font-semibold">Recent app versions <span className="font-normal text-muted-foreground">· mobile · by active users</span></h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Version</TableHead>
                      <TableHead className="text-right">Active users</TableHead>
                      <TableHead className="text-right">Crash-free</TableHead>
                      <TableHead className="text-right">Crash rate</TableHead>
                      <TableHead className="text-right">Events</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.crashVersions.map((v) => (
                      <TableRow key={v.app_version}>
                        <TableCell className="font-medium">v{v.app_version}</TableCell>
                        <TableCell className="text-right tabular-nums text-muted-foreground">{fmtNum(v.au)}</TableCell>
                        <TableCell className={cn("text-right font-medium tabular-nums", v.cf >= TARGET.crashFree ? "text-emerald-600" : "text-amber-600")}>{fmtPct(v.cf)}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmtPct(1 - v.cf)}</TableCell>
                        <TableCell className="text-right tabular-nums text-muted-foreground">{fmtNum(v.ce)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <p className="mt-3 text-xs text-muted-foreground">Below the {fmtPct0(TARGET.crashFree)} target is amber. <code>app_exception</code> gives the rate &amp; version, not the stack trace — root-cause needs Crashlytics export.</p>
              </Card>
            </Section>

            {/* Market quality */}
            <Section title="Market quality" aside={<span className="text-sm text-muted-foreground">top mobile markets · {isMonth ? "MAU · MoM" : "WAU · WoW"}</span>}>
              <Card className="p-5">
                <div className="flex flex-col">
                  {mq.map((m, i) => (
                    <div key={m.country} className={cn("flex items-center gap-3 py-2.5", i > 0 && "border-t")}>
                      <span className="w-28 shrink-0 text-sm font-medium">{m.country}</span>
                      <div className="flex-1">
                        <div className="h-2 rounded-full bg-muted">
                          <div className="h-2 rounded-full bg-primary" style={{ width: `${(m.value / mqMax) * 100}%` }} />
                        </div>
                      </div>
                      <span className="w-16 shrink-0 text-right text-sm tabular-nums">{fmtCompact(m.value)}</span>
                      {m.wow !== null
                        ? <span className={cn("w-16 shrink-0 text-right text-sm font-semibold tabular-nums", m.wow >= 0 ? "text-emerald-600" : "text-red-600")}>{m.wow >= 0 ? "▲" : "▼"}{fmtPct(Math.abs(m.wow))}</span>
                        : <span className="w-16 shrink-0" />}
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs text-muted-foreground">{isMonth ? "Monthly active users by market, MoM vs the prior clean month (April excluded). Reach is concentrated — Indonesia + India ≈ 40%." : "Every top market is flat-to-shrinking WoW — reach is concentrated (Indonesia + India ≈ 40%) but not growing; a reactivation lever, not just acquisition."}</p>
              </Card>
            </Section>

            {/* Actions */}
            <Section title="What to do next">
              <div className="grid gap-4 lg:grid-cols-3">
                {[
                  { tone: "text-red-600", head: "🔴 Fix first", items: ["Instrument core browser features (Shield / set-default) — 0 events today", "Churn > acquisition — plug the leak before buying more installs", "Watch release v2.6.6 (91.3% crash-free)"] },
                  { tone: "text-amber-600", head: "🟡 Invest in", items: ["Reactivation in Indonesia / India (markets flat-to-shrinking)", "Set-default-browser activation flow", "Wallet adoption — see the Wallet tab"] },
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
                <li><strong className="text-foreground">Crash-free</strong> — Android/iOS from <code>app_exception</code>; desktop untracked. The April-2026 desktop bot spike is excluded from both the weekly views and the monthly trend/MoM comparisons.</li>
                <li><strong className="text-foreground">Browser scope</strong> — this tab is the Herond Browser product; the in-browser Wallet feature has its own tab. Organic only; queried client-side from parquet via DuckDB-WASM.</li>
              </ul>
            </Section>
          </>
        );
      })()}
    </main>
  );
}
