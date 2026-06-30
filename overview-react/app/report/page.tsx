"use client";

import type { ReactNode } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Label, Pie, PieChart, XAxis, YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent, type ChartConfig } from "@/components/ui/chart";
import { SiAndroid, SiApple } from "@icons-pack/react-simple-icons";
import { cn } from "@/lib/utils";
import { pivotSeries } from "@/lib/data";
import { useOverview } from "@/lib/use-overview";
import { Delta, ErrorCard, Section, StatusPill, fmtCompact, fmtNum, fmtPct, fmtPct0, fmtPctRaw, monthLabel, weekRangeLabel } from "@/components/dash";
import { MetricCard, Spark } from "@/components/metric";

const OS_ALL = ["Windows", "macOS", "Android", "iOS"] as const;
type Os = (typeof OS_ALL)[number];
const OS_COLOR: Record<Os, string> = { Windows: "#3373f6", macOS: "#a855f7", Android: "#16c784", iOS: "#f59e0b" };
function MicrosoftIcon(props: React.SVGProps<SVGSVGElement>) {
  return (<svg viewBox="0 0 23 23" {...props}><path fill="#f25022" d="M1 1h10v10H1z" /><path fill="#7fba00" d="M12 1h10v10H12z" /><path fill="#00a4ef" d="M1 12h10v10H1z" /><path fill="#ffb900" d="M12 12h10v10H12z" /></svg>);
}
const OS_ICON: Record<Os, React.ComponentType<React.SVGProps<SVGSVGElement>>> = { Windows: MicrosoftIcon, macOS: SiApple, Android: SiAndroid, iOS: SiApple };
function OsIcon({ os, className }: { os: Os; className?: string }) { const I = OS_ICON[os]; return <I className={cn("size-4", className)} aria-hidden />; }
const TARGET = { crashFree: 0.995, d7: 0.1 };
const COMPETITORS: { name: string; d1: number; d7: number; d30: number; note?: string }[] = [
  { name: "Chrome", d1: 0.708875, d7: 0.677619, d30: 0.662972, note: "pre-installed default" },
  { name: "Brave", d1: 0.497262, d7: 0.385097, d30: 0.326653 },
  { name: "Cốc Cốc", d1: 0.456423, d7: 0.32385, d30: 0.241362 },
  { name: "Firefox", d1: 0.391823, d7: 0.277418, d30: 0.225197 },
  { name: "Edge", d1: 0.296411, d7: 0.186582, d30: 0.130704 },
];

// Explanation + insight block under each mirrored section.
function Read({ children }: { children: ReactNode }) {
  return (
    <Card className="mt-4 border-l-4 border-l-primary bg-primary/[0.03] p-5">
      <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </Card>
  );
}

export default function ReportPage() {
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
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Report</h1>
            <p className="mt-2 max-w-[62ch] text-muted-foreground">The same numbers &amp; charts as Browser Pulse (weekly, all platforms) — each section followed by what it means and the insight to take from it.</p>
          </div>
          {data && <Badge variant="secondary" className="gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />as of {data.pulse.data_as_of}</Badge>}
        </div>
      </header>

      {!data ? (
        <div className="mt-8 grid gap-4 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-xl" />)}</div>
      ) : (() => {
        // ---- replicate Browser Pulse computes, weekly · all platforms ----
        const os = [...OS_ALL];
        const cfg: ChartConfig = {}; for (const k of os) cfg[k] = { label: k, color: OS_COLOR[k] };
        const pv = pivotSeries(data.weekly);
        const complete = pv.data.filter((p) => os.every((k) => typeof p[k] === "number"));
        const last = complete.at(-1) ?? {}; const prev = complete.at(-2);
        const perOs = os.map((k) => {
          const value = Number((last as Record<string, number>)[k] ?? 0);
          const prevVal = Number((prev as Record<string, number> | undefined)?.[k] ?? 0);
          const series = pv.data.map((p) => ({ period: p.period as string, value: Number(p[k]) || 0 }));
          return { os: k, value, prevVal, wow: prevVal ? value / prevVal - 1 : 0, fill: `var(--color-${k})`, hex: OS_COLOR[k], series };
        });
        const total = perOs.reduce((s, d) => s + d.value, 0);
        const prevTotal = perOs.reduce((s, d) => s + d.prevVal, 0);
        const totalDelta = prevTotal ? total / prevTotal - 1 : 0;
        const trendData = pv.data.map((p) => { const o: Record<string, number | string> = { period: p.period as string }; for (const k of os) o[k] = (p[k] as number) ?? 0; return o; });
        const totalSeries = trendData.map((p) => ({ period: p.period as string, value: os.reduce((s, k) => s + (Number(p[k]) || 0), 0) }));
        const curP = (complete.at(-1)?.period as string) ?? ""; const prevP = (complete.at(-2)?.period as string) ?? "";

        const pick = (pts: { period: string }[], key: string) => {
          const s = pts.map((p) => ({ period: p.period, value: Number((p as unknown as Record<string, number>)[key]) || 0 }));
          return { s, value: s.at(-1)?.value ?? 0, delta: s.at(-2)?.value ? (s.at(-1)!.value / s.at(-2)!.value - 1) : 0 };
        };
        const eng = pick(data.engaged, "engaged_minutes");
        const mobileActive = Number((last as Record<string, number>)["Android"] ?? 0) + Number((last as Record<string, number>)["iOS"] ?? 0);
        const habit = pick(data.whuWeekly, "whu");

        const nuLast = data.newUsersOsWeekly.at(-1); const nuPrevRow = data.newUsersOsWeekly.at(-2);
        const nuVal = (row: typeof nuLast, o: Os) => Number((row as unknown as Record<string, number>)?.[o] ?? 0);
        const nuOs = os.map((o) => ({ os: o, value: nuVal(nuLast, o) })).sort((a, b) => b.value - a.value);
        const nuTotal = os.reduce((s, o) => s + nuVal(nuLast, o), 0);
        const nuDelta = os.reduce((s, o) => s + nuVal(nuPrevRow, o), 0) ? nuTotal / os.reduce((s, o) => s + nuVal(nuPrevRow, o), 0) - 1 : 0;
        const nuMax = Math.max(...nuOs.map((x) => x.value), 1);

        const fl = data.wauFlowWeekly.at(-1) ?? { period: "", retained: 0, churned: 0, resurrected: 0, new_active: 0 };
        const wauNow = fl.retained + fl.new_active + fl.resurrected;
        const net = wauNow - (fl.retained + fl.churned);

        const wkLast = pv.data.at(-1) ?? {};
        const stickOs = os.map((o) => { const wau = Number((wkLast as Record<string, number>)[o] ?? 0); const dau = Number((data.dauOs as unknown as Record<string, number>)[o] ?? 0); return { os: o, stick: wau ? dau / wau : 0 }; }).sort((a, b) => b.stick - a.stick);
        const stickDau = os.reduce((s, o) => s + Number((data.dauOs as unknown as Record<string, number>)[o] ?? 0), 0);
        const stickWau = os.reduce((s, o) => s + Number((wkLast as Record<string, number>)[o] ?? 0), 0);
        const stickOverall = stickWau ? stickDau / stickWau : 0;
        const stickMax = Math.max(...stickOs.map((x) => x.stick), 0.0001);

        const retMap = new Map(data.retOs.map((r) => [r.platform, r]));
        const retRows = os.map((o) => { const r = retMap.get(o); const cohort = r?.cohort ?? 0; return { os: o, has: !!r && cohort > 0, cohort, d1: cohort ? r!.d1r / cohort : 0, d7: cohort ? r!.d7r / cohort : 0, d30: cohort ? r!.d30r / cohort : 0 }; });
        const retSel = os.map((o) => retMap.get(o)).filter((r): r is NonNullable<typeof r> => !!r);
        const cohortSum = retSel.reduce((s, r) => s + r.cohort, 0);
        const totD1 = cohortSum ? retSel.reduce((s, r) => s + r.d1r, 0) / cohortSum : 0;
        const totD7 = cohortSum ? retSel.reduce((s, r) => s + r.d7r, 0) / cohortSum : 0;
        const totD30 = cohortSum ? retSel.reduce((s, r) => s + r.d30r, 0) / cohortSum : 0;

        const dlTot = (r?: { Android: number; iOS: number; Desktop: number }) => (r ? r.Android + r.iOS + r.Desktop : 0);
        const dlNow = data.downloads.at(-1); const dlPrevRow = data.downloads.at(-2);
        const dlMom = dlTot(dlPrevRow) ? dlTot(dlNow) / dlTot(dlPrevRow) - 1 : 0;
        const dlCard = (k: "Android" | "iOS" | "Desktop") => { const cur = Number(dlNow?.[k] ?? 0); const p = Number(dlPrevRow?.[k] ?? 0); return { cur, delta: p ? cur / p - 1 : 0, series: data.downloads.map((d) => ({ period: d.period, value: d[k] })) }; };
        const dlA = dlCard("Android"), dlI = dlCard("iOS"), dlD = dlCard("Desktop");
        const dlConfig: ChartConfig = { Android: { label: "Android", color: "#16c784" }, iOS: { label: "iOS", color: "#f59e0b" }, Desktop: { label: "Desktop", color: "#3373f6" } };

        const crashOs = (os.map((o) => o === "Android" ? { os: o, cf: data.crash.android_cf } : o === "iOS" ? { os: o, cf: data.crash.ios_cf } : null).filter(Boolean) as { os: Os; cf: number }[]).sort((a, b) => a.cf - b.cf);
        const worstCrashOs = crashOs[0]?.os;
        const versionsSorted = [...data.crashVersions].sort((a, b) => a.cf - b.cf);
        const worstVer = data.crashVersions.filter((v) => v.au >= 5000).sort((a, b) => a.cf - b.cf)[0];
        const iosWorst = data.crashVersions.find((v) => v.app_version === worstVer?.app_version && v.platform === "iOS");

        const mq = data.markets.map((m) => ({ country: m.country, value: m.wau, delta: m.wow as number | null }));
        const mqMax = mq[0]?.value ?? 1;

        const androidD7 = retRows.find((r) => r.os === "Android")?.d7 ?? 0;
        const androidShare = total ? (perOs.find((p) => p.os === "Android")?.value ?? 0) / total : 0;

        return (
          <>
            {/* North-star */}
            <Section title="North-star" aside={<span className="text-sm text-muted-foreground">the numbers the whole team moves</span>}>
              <div className="grid gap-4 lg:grid-cols-3">
                <MetricCard title="Weekly Engaged Attention" grain="week" value={`${fmtCompact(eng.value / 60)} h`} sub={mobileActive ? `≈ ${((eng.value / mobileActive) / 60).toFixed(1)} h / user` : undefined} delta={eng.delta} deltaLabel="WoW · mobile" ok={eng.delta >= 0} spark={eng.s} sparkFmt={(n) => `${fmtCompact(n / 60)} h`} />
                <MetricCard title="Total WAU" grain="week" value={fmtNum(total)} delta={totalDelta} deltaLabel="WoW" ok={totalDelta >= 0} spark={totalSeries} />
                <MetricCard title="Weekly Habitual Users (≥3 days)" grain="week" value={fmtNum(habit.value)} delta={habit.delta} deltaLabel="WoW" ok={habit.delta >= 0} spark={habit.s} />
              </div>
              <Read>
                <p><strong>What these are.</strong> <em>Engaged Attention</em> = total active in-browser time (GA4 <code>engagement_time_msec</code>), shown <strong>mobile-only</strong> because desktop&rsquo;s field is a broken cumulative counter (over-counts ~100× — fix in <code>tickets/ENGAGEMENT_TIME_MSEC_FIX.md</code>). <em>Total WAU</em> = distinct users active this week. <em>Habitual</em> = users active ≥3 days in the week (your loyal core).</p>
                <p><strong>Insight.</strong> WAU sits at <strong>{fmtNum(total)}</strong> and is flat-to-down WoW ({totalDelta >= 0 ? "+" : ""}{fmtPct(totalDelta)}) — the team isn&rsquo;t growing the active base week to week. Engaged per user (~{mobileActive ? ((eng.value / mobileActive) / 60).toFixed(1) : "—"} h) and habitual usage are the quality signals to defend while fixing retention below.</p>
              </Read>
            </Section>

            {/* Growth — WAU flow + trend + platform mix */}
            <Section title="Growth — what changed" aside={<span className="text-sm text-muted-foreground">WAU flow · all platforms · WoW</span>}>
              <Card className="p-5">
                <h3 className="text-sm font-semibold">Weekly Active Users (WAU)</h3>
                <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-2xl font-bold tabular-nums">{fmtNum(wauNow)}</span>
                  <span className={cn("text-sm font-semibold tabular-nums", net >= 0 ? "text-emerald-600" : "text-red-600")}>{net >= 0 ? "▲" : "▼"} {fmtNum(Math.abs(net))} vs last week</span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { l: "Retained", v: fl.retained, key: "retained", c: "text-foreground", s: "", spk: "#64748b" },
                    { l: "New", v: fl.new_active, key: "new_active", c: "text-emerald-600", s: "+", spk: "#16c784" },
                    { l: "Resurrected", v: fl.resurrected, key: "resurrected", c: "text-emerald-600", s: "+", spk: "#16c784" },
                    { l: "Churned", v: fl.churned, key: "churned", c: "text-red-600", s: "−", spk: "#ef4444" },
                  ].map((x) => (
                    <div key={x.l} className="rounded-lg border p-3">
                      <div className="text-xs text-muted-foreground">{x.l}</div>
                      <div className={cn("mt-0.5 text-lg font-bold tabular-nums", x.c)}>{x.s}{fmtNum(x.v)}</div>
                      <Spark data={data.wauFlowWeekly.map((p) => ({ period: p.period, value: (p as unknown as Record<string, number>)[x.key] }))} label={x.l} grain="week" color={x.spk} className="mt-1.5 h-8 w-full" />
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="mt-4 p-5">
                <h3 className="mb-3 text-sm font-semibold">WAU trend — by platform</h3>
                <ChartContainer config={cfg} className="h-[280px] w-full">
                  <AreaChart data={trendData} margin={{ left: 4, right: 8, top: 8 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="period" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
                    <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v) => fmtCompact(v as number)} />
                    <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => weekRangeLabel(String(p?.[0]?.payload?.period ?? ""))} />} />
                    {os.map((p) => <Area key={p} type="monotone" dataKey={p} stackId="1" stroke={`var(--color-${p})`} fill={`var(--color-${p})`} fillOpacity={0.25} strokeWidth={2} />)}
                  </AreaChart>
                </ChartContainer>
              </Card>

              <div className="mt-4 grid gap-4 lg:grid-cols-3">
                <Card className="p-5">
                  <h3 className="text-sm font-semibold">Total &amp; mix</h3>
                  <ChartContainer config={cfg} className="mx-auto aspect-square max-h-[210px] w-full">
                    <PieChart>
                      <ChartTooltip cursor={false} content={<ChartTooltipContent nameKey="os" />} />
                      <Pie data={perOs} dataKey="value" nameKey="os" innerRadius={58} strokeWidth={3}>
                        {perOs.map((d) => <Cell key={d.os} fill={d.fill} />)}
                        <Label content={({ viewBox }) => viewBox && "cx" in viewBox ? (<text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle"><tspan x={viewBox.cx} y={viewBox.cy} className="fill-foreground text-2xl font-bold">{fmtNum(total)}</tspan><tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 20} className="fill-muted-foreground text-xs">WAU</tspan></text>) : null} />
                      </Pie>
                    </PieChart>
                  </ChartContainer>
                </Card>
                <div className="grid grid-cols-2 gap-4 lg:col-span-2">
                  {perOs.map((d) => (
                    <Card key={d.os} className="gap-0 p-5">
                      <div className="flex items-center gap-2">
                        <span className="grid size-6 place-items-center rounded-md" style={{ background: `${d.hex}1f`, color: d.hex }}><OsIcon os={d.os} /></span>
                        <span className="text-sm font-semibold">{d.os}</span>
                        <span className="ml-auto text-xs text-muted-foreground tabular-nums">{((d.value / total) * 100).toFixed(1)}%</span>
                      </div>
                      <div className="mt-2 text-2xl font-bold tracking-tight tabular-nums">{fmtNum(d.value)}</div>
                      <div className="mt-1"><Delta value={d.wow} label="WoW" /></div>
                      <Spark data={d.series} label={d.os} grain="week" color={d.hex} />
                    </Card>
                  ))}
                </div>
              </div>
              <Read>
                <p><strong>What this is.</strong> WAU decomposes into <strong>Retained {fmtNum(fl.retained)}</strong> + <strong>New {fmtNum(fl.new_active)}</strong> + <strong>Resurrected {fmtNum(fl.resurrected)}</strong>, with <strong>Churned {fmtNum(fl.churned)}</strong> shown to explain the net change. The trend &amp; donut split that total by platform.</p>
                <p><strong>Insight.</strong> It&rsquo;s a <strong>leaky bucket</strong>: acquisition (new + resurrected = {fmtNum(fl.new_active + fl.resurrected)}) is large but churn ({fmtNum(fl.churned)}) is larger → net <strong className={net >= 0 ? "text-emerald-600" : "text-red-600"}>{net >= 0 ? "+" : "−"}{fmtNum(Math.abs(net))}</strong>. The product is <strong>~{fmtPct0(androidShare)} Android</strong>; desktop is a sliver. Adding installs won&rsquo;t grow WAU until retention improves.</p>
              </Read>
            </Section>

            {/* Leading indicators */}
            <Section title="Leading indicators" aside={<span className="text-sm text-muted-foreground">predict future WAU</span>}>
              <div className="grid grid-cols-2 gap-4">
                <Card className="gap-0 p-5">
                  <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">New users / week</span>
                  <div className="mt-1.5 text-3xl font-bold tracking-tight tabular-nums">{fmtNum(nuTotal)}</div>
                  <div className="mt-1.5"><Delta value={nuDelta} label="WoW" /></div>
                  <div className="mt-4 space-y-2">
                    {nuOs.map((s) => (
                      <div key={s.os} className="flex items-center gap-2 text-sm">
                        <OsIcon os={s.os} className="size-3.5" /><span className="w-16 shrink-0 text-xs text-muted-foreground">{s.os}</span>
                        <div className="h-2 flex-1 rounded-full bg-muted"><div className="h-2 rounded-full" style={{ width: `${(s.value / nuMax) * 100}%`, background: OS_COLOR[s.os] }} /></div>
                        <span className="w-14 shrink-0 text-right tabular-nums">{fmtNum(s.value)}</span>
                      </div>
                    ))}
                  </div>
                </Card>
                <Card className="gap-0 p-5">
                  <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Stickiness (DAU/WAU)</span>
                  <div className="mt-1.5 flex items-baseline gap-2"><span className="text-3xl font-bold tracking-tight tabular-nums">{fmtPct(stickOverall)}</span><span className="text-xs font-medium text-muted-foreground">≈ {(stickOverall * 7).toFixed(1)} days / week</span></div>
                  <div className="mt-4 space-y-2">
                    {stickOs.map((s) => (
                      <div key={s.os} className="flex items-center gap-2 text-sm">
                        <OsIcon os={s.os} className="size-3.5" /><span className="w-16 shrink-0 text-xs text-muted-foreground">{s.os}</span>
                        <div className="h-2 flex-1 rounded-full bg-muted"><div className="h-2 rounded-full" style={{ width: `${(s.stick / stickMax) * 100}%`, background: OS_COLOR[s.os] }} /></div>
                        <span className="w-12 shrink-0 text-right tabular-nums">{fmtPct(s.stick)}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
              <Card className="mt-4 p-5">
                <h3 className="mb-3 text-sm font-semibold">Retention by platform <span className="font-normal text-muted-foreground">· matured cohorts (30–60d) · D1 / D7 / D30</span></h3>
                <Table>
                  <TableHeader><TableRow><TableHead>Platform</TableHead><TableHead className="text-right">Cohort</TableHead><TableHead className="text-right">D1</TableHead><TableHead className="text-right">D7</TableHead><TableHead className="text-right">D30</TableHead></TableRow></TableHeader>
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
                      <TableCell>Total · 4/4</TableCell><TableCell className="text-right tabular-nums">{fmtNum(cohortSum)}</TableCell><TableCell className="text-right tabular-nums">{fmtPct(totD1)}</TableCell><TableCell className={cn("text-right tabular-nums", totD7 >= TARGET.d7 ? "text-emerald-600" : "text-amber-600")}>{fmtPct(totD7)}</TableCell><TableCell className="text-right tabular-nums">{fmtPct(totD30)}</TableCell>
                    </TableRow>
                    <TableRow className="hover:bg-transparent"><TableCell colSpan={5} className="pt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Competitor browsers · Google Play · Android · Apr 2026</TableCell></TableRow>
                    {COMPETITORS.map((c) => (
                      <TableRow key={c.name} className="text-muted-foreground hover:bg-transparent">
                        <TableCell><span className="font-medium text-foreground/80">{c.name}</span>{c.note && <span className="ml-1.5 text-[10px]">({c.note})</span>}</TableCell>
                        <TableCell className="text-right">—</TableCell><TableCell className="text-right tabular-nums">{fmtPct(c.d1)}</TableCell><TableCell className="text-right tabular-nums">{fmtPct(c.d7)}</TableCell><TableCell className="text-right tabular-nums">{fmtPct(c.d30)}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="text-muted-foreground hover:bg-transparent"><TableCell>Industry avg (mobile apps)</TableCell><TableCell className="text-right">—</TableCell><TableCell className="text-right tabular-nums">~25%</TableCell><TableCell className="text-right tabular-nums">~11%</TableCell><TableCell className="text-right tabular-nums">~6%</TableCell></TableRow>
                  </TableBody>
                </Table>
              </Card>
              <Read>
                <p><strong>What these are.</strong> <em>New users</em> = first-time users this week, ranked by platform. <em>Stickiness</em> = DAU/WAU (days-per-week of use). <em>Retention</em> = of a cohort, the share still active at D1/D7/D30, benchmarked against competitor browsers (Google Play, Apr 2026; Chrome is the pre-installed default so it&rsquo;s structurally higher).</p>
                <p><strong>Insight.</strong> Acquisition is <strong>~{fmtPct0(nuOs[0] && nuTotal ? nuOs[0].value / nuTotal : 0)} {nuOs[0]?.os}</strong>. Mobile is far stickier than desktop ({stickOs.map((s) => `${s.os} ${fmtPct0(s.stick)}`).join(" · ")}). The headline problem is retention: <strong className="text-red-600">D7 ≈ {fmtPct(androidD7)}</strong> on Android — below the generic-app average (~11%) and ~5× worse than Brave ({fmtPct0(0.385)}). D1 (~{fmtPct0(retRows.find((r) => r.os === "Android")?.d1 ?? 0)}) is fine, so the leak is <strong>week-1 activation → habit</strong>, not first impression.</p>
              </Read>
            </Section>

            {/* Downloads */}
            <Section title="Downloads &amp; acquisition" aside={<span className="flex items-center gap-2 text-sm text-muted-foreground"><Badge variant="secondary" className="font-semibold">Always monthly</Badge>installs · all platforms</span>}>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <MetricCard title="Downloads / month" value={fmtNum(dlTot(dlNow))} delta={dlMom} deltaLabel="MoM" ok={dlMom >= 0} spark={data.downloads.map((d) => ({ period: d.period, value: dlTot(d) }))} grain="month" />
                <MetricCard title="Android" value={fmtNum(dlA.cur)} delta={dlA.delta} deltaLabel="MoM" spark={dlA.series} grain="month" accent="#16c784" />
                <MetricCard title="iOS" value={fmtNum(dlI.cur)} delta={dlI.delta} deltaLabel="MoM" spark={dlI.series} grain="month" accent="#f59e0b" />
                <MetricCard title="Desktop" value={fmtNum(dlD.cur)} sub="Win + macOS" delta={dlD.delta} deltaLabel="MoM" spark={dlD.series} grain="month" accent="#3373f6" />
              </div>
              <Card className="mt-4 p-5">
                <h3 className="mb-3 text-sm font-semibold">Monthly downloads by platform</h3>
                <ChartContainer config={dlConfig} className="h-[260px] w-full">
                  <BarChart data={data.downloads} margin={{ left: 4, right: 8, top: 8 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="period" tickLine={false} axisLine={false} tickMargin={8} minTickGap={20} tickFormatter={(v) => monthLabel(String(v))} />
                    <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v) => fmtCompact(v as number)} />
                    <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => monthLabel(String(p?.[0]?.payload?.period ?? ""))} />} />
                    <ChartLegend content={<ChartLegendContent />} />
                    <Bar dataKey="Android" stackId="d" fill="var(--color-Android)" /><Bar dataKey="iOS" stackId="d" fill="var(--color-iOS)" /><Bar dataKey="Desktop" stackId="d" fill="var(--color-Desktop)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ChartContainer>
              </Card>
              <Read>
                <p><strong>What this is.</strong> Monthly installs by platform (always monthly — acquisition is reported per calendar month). Downloads feed the &ldquo;new users&rdquo; indicator above.</p>
                <p><strong>Insight.</strong> Acquisition is <strong>mobile-led, Android-dominant</strong> and <strong>cooling</strong> ({dlMom >= 0 ? "+" : ""}{fmtPct(dlMom)} MoM, off the Feb ~83K peak toward ~{fmtCompact(dlTot(dlNow))}/mo). The slowdown is almost entirely the Android channel; iOS &amp; desktop are tiny but steady. Acquisition cooling + weak retention is the core growth risk.</p>
              </Read>
            </Section>

            {/* Stability */}
            <Section title="Stability · crash-free &amp; crash rate" aside={<span className="text-sm text-muted-foreground">mobile · 30-day · from app_exception</span>}>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {os.map((o) => {
                  const m = o === "Android" ? { cf: data.crash.android_cf, cu: data.crash.android_crashed, ce: data.crash.android_events } : o === "iOS" ? { cf: data.crash.ios_cf, cu: data.crash.ios_crashed, ce: data.crash.ios_events } : null;
                  return (
                    <Card key={o} className="gap-0 p-5">
                      <div className="flex items-center justify-between gap-2"><span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground"><OsIcon os={o} className="size-3.5" />{o}</span>{m && <StatusPill ok={m.cf >= TARGET.crashFree} />}</div>
                      {m ? (<><div className="mt-1.5 text-3xl font-bold tracking-tight tabular-nums">{fmtPct(m.cf)}</div><div className={cn("mt-1.5 flex items-center gap-1.5 text-sm font-medium", m.cf >= TARGET.crashFree ? "text-emerald-600" : "text-amber-600")}>crash rate {fmtPct(1 - m.cf)}{o === worstCrashOs && crashOs.length > 1 && <span className="rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-red-600">highest</span>}</div><div className="mt-1 text-xs text-muted-foreground tabular-nums">{fmtNum(m.cu)} users · {fmtNum(m.ce)} events</div></>) : (<><div className="mt-1.5 text-2xl font-semibold text-muted-foreground">—</div><div className="mt-1.5 text-sm text-muted-foreground">desktop crash not tracked yet</div></>)}
                    </Card>
                  );
                })}
              </div>
              {worstVer && (
                <div className="mt-4 rounded-lg border-l-[3px] border-l-amber-500 bg-amber-500/10 px-4 py-3"><p className="text-sm"><span className="font-bold">⚠ Watch this release.</span> v{worstVer.app_version} on <strong>{worstVer.platform}</strong> is only {fmtPct(worstVer.cf)} crash-free — {fmtNum(worstVer.cu)} of {fmtNum(worstVer.au)} users crashed ({fmtNum(worstVer.ce)} events), far below the ~99% of other builds.</p></div>
              )}
              <Card className="mt-4 p-5">
                <h3 className="mb-3 text-sm font-semibold">App versions <span className="font-normal text-muted-foreground">· mobile · 30-day · by crash rate</span></h3>
                <Table>
                  <TableHeader><TableRow><TableHead>Version</TableHead><TableHead>Platform</TableHead><TableHead className="text-right">Active users</TableHead><TableHead className="text-right">Crash-free</TableHead><TableHead className="text-right">Crash rate</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {versionsSorted.slice(0, 8).map((v, i) => (
                      <TableRow key={`${v.platform}-${v.app_version}`} className={cn(i === 0 && v.cf < TARGET.crashFree && "bg-amber-500/10")}>
                        <TableCell className="font-medium">v{v.app_version}{i === 0 && v.cf < TARGET.crashFree && <span className="ml-1.5 rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-red-600">worst</span>}</TableCell>
                        <TableCell><span className="flex items-center gap-1.5 text-muted-foreground">{(v.platform === "Android" || v.platform === "iOS") && <OsIcon os={v.platform} className="size-3.5" />}{v.platform}</span></TableCell>
                        <TableCell className="text-right tabular-nums text-muted-foreground">{fmtNum(v.au)}</TableCell>
                        <TableCell className={cn("text-right font-medium tabular-nums", v.cf >= TARGET.crashFree ? "text-emerald-600" : "text-amber-600")}>{fmtPct(v.cf)}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmtPct(1 - v.cf)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
              <Read>
                <p><strong>What this is.</strong> Crash-free users (30-day) per platform and per app version, from the <code>app_exception</code> event. Desktop (Windows/macOS) has no crash telemetry yet (<code>tickets/DESKTOP_CRASH_TRACKING.md</code>).</p>
                <p><strong>Insight.</strong> Android is the <strong>highest-crashing</strong> platform ({fmtPct(1 - data.crash.android_cf)}) vs iOS ({fmtPct(1 - data.crash.ios_cf)}). The cause is concentrated in <strong>v{worstVer?.app_version} on Android ({worstVer ? fmtPct(worstVer.cf) : "—"} crash-free)</strong>{iosWorst ? <> — the same version on iOS is healthy ({fmtPct(iosWorst.cf)})</> : ""}, i.e. an <strong>Android-specific regression</strong>. Roll back / hotfix that one build.</p>
              </Read>
            </Section>

            {/* Market quality */}
            <Section title="Market quality" aside={<span className="text-sm text-muted-foreground">top mobile markets · WAU · WoW</span>}>
              <Card className="p-5">
                <div className="flex flex-col">
                  {mq.map((m, i) => (
                    <div key={m.country} className={cn("flex items-center gap-3 py-2.5", i > 0 && "border-t")}>
                      <span className="w-28 shrink-0 text-sm font-medium">{m.country}</span>
                      <div className="flex-1"><div className="h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary" style={{ width: `${(m.value / mqMax) * 100}%` }} /></div></div>
                      <span className="w-16 shrink-0 text-right text-sm tabular-nums">{fmtCompact(m.value)}</span>
                      {m.delta !== null ? <span className={cn("w-16 shrink-0 text-right text-sm font-semibold tabular-nums", m.delta >= 0 ? "text-emerald-600" : "text-red-600")}>{m.delta >= 0 ? "▲" : "▼"}{fmtPct(Math.abs(m.delta))}</span> : <span className="w-16 shrink-0" />}
                    </div>
                  ))}
                </div>
              </Card>
              <Read>
                <p><strong>What this is.</strong> Top mobile markets by WAU, with WoW change.</p>
                <p><strong>Insight.</strong> Reach is <strong>concentrated</strong> — {mq.slice(0, 2).map((m) => m.country).join(" + ")} ≈ 40% — and every top market is <strong>flat-to-shrinking WoW</strong>. That points to a <strong>reactivation</strong> play in the core markets, not just chasing new geographies.</p>
              </Read>
            </Section>

            {/* Bottom line */}
            <Section title="Bottom line">
              <Card className="border-l-4 border-l-primary p-5">
                <p className="text-sm leading-relaxed">Herond Browser <strong>acquires but doesn&rsquo;t retain</strong>: WAU {fmtNum(total)} is flat, churn outruns acquisition (net {net >= 0 ? "+" : "−"}{fmtNum(Math.abs(net))}/wk), and D7 retention (~{fmtPct0(androidD7)}) trails every competitor. Acquisition is cooling and Android-only. Two fixes dominate — <strong>week-1 activation</strong> (the retention leak) and <strong>hotfix v{worstVer?.app_version} on Android</strong> (the crash regression) — while protecting the resurrection engine ({fmtCompact(fl.resurrected)}/wk) and iOS quality. Two signals are still untrustworthy and ticketed: desktop engaged-time and desktop crashes.</p>
              </Card>
            </Section>
          </>
        );
      })()}
    </main>
  );
}
