"use client";

import { useMemo, useState } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Label,
  Pie, PieChart, XAxis, YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { SiAndroid, SiApple } from "@icons-pack/react-simple-icons";
import { Bug } from "lucide-react";
import { cn } from "@/lib/utils";
import { pivotSeries } from "@/lib/data";
import { useOverview } from "@/lib/use-overview";
import { useWeb3 } from "@/lib/web3";
import { Delta, ErrorCard, Kpi, fmtCompact, fmtNum, fmtPct, fmtPct0, monthLabel, Section, StatusPill, weekRangeLabel } from "@/components/dash";
import { InfoTip, MetricCard, Spark } from "@/components/metric";

// Friendly labels for web3 domain categories (domain_view).
const WEB3_CAT_LABEL: Record<string, string> = {
  "DePIN/farm": "DePIN / airdrop", CEX: "Exchanges (CEX)", "Wallet/infra": "Wallet & tools",
  "Quest/airdrop": "Quest platforms", "DeFi/DEX": "DeFi / DEX", NFT: "NFT",
};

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
const APRIL = "2026-04"; // desktop bot-spike month

// Competitor browser retention, Google Play, all countries, April 2026 (third-party
// estimate). Android installs, so compare to our Android row. Chrome is the pre-installed
// Android default → its curve is structurally inflated (users don't choose to install it).
const COMPETITORS: { name: string; d1: number; d7: number; d30: number; note?: string }[] = [
  { name: "Chrome", d1: 0.708875, d7: 0.677619, d30: 0.662972, note: "pre-installed default" },
  { name: "Brave", d1: 0.497262, d7: 0.385097, d30: 0.326653 },
  { name: "Cốc Cốc", d1: 0.456423, d7: 0.32385, d30: 0.241362 },
  { name: "Firefox", d1: 0.391823, d7: 0.277418, d30: 0.225197 },
  { name: "Edge", d1: 0.296411, d7: 0.186582, d30: 0.130704 },
];

export default function Page() {
  const { data, error } = useOverview();
  const { data: web3 } = useWeb3();
  const [grain, setGrain] = useState<Grain>("week");
  const [osSel, setOsSel] = useState<Os[]>([...OS_ALL]);
  const [cleanBotSpike, setCleanBotSpike] = useState(false);
  const [trendHidden, setTrendHidden] = useState<Os[]>([]); // platforms toggled off in the WAU/MAU trend
  const [crashSort, setCrashSort] = useState<"users" | "rate">("users");

  const isMonth = grain !== "week";
  const dropApril = isMonth && cleanBotSpike;

  const view = useMemo(() => {
    if (!data) return null;
    const os = (osSel.length ? osSel : [...OS_ALL]).slice().sort((a, b) => OS_ALL.indexOf(a) - OS_ALL.indexOf(b));
    const rawPivot = pivotSeries(grain === "week" ? data.weekly : data.monthly);
    const pivot = dropApril
      ? { data: rawPivot.data.filter((p) => p.period !== APRIL), platforms: rawPivot.platforms }
      : rawPivot;
    const cfg: ChartConfig = {};
    for (const k of os) cfg[k] = { label: k, color: OS_COLOR[k] };
    const complete = pivot.data.filter((p) => os.every((k) => typeof p[k] === "number"));
    const last = complete.at(-1) ?? {};
    const prev = complete.at(-2);
    const perOs = os.map((k) => {
      const value = Number((last as Record<string, number>)[k] ?? 0);
      const prevVal = Number((prev as Record<string, number> | undefined)?.[k] ?? 0);
      const series = pivot.data.map((p) => ({ period: p.period as string, value: Number(p[k]) || 0 }));
      return { os: k, value, prevVal, wow: prevVal ? value / prevVal - 1 : 0, fill: `var(--color-${k})`, hex: OS_COLOR[k], series };
    });
    const total = perOs.reduce((s, d) => s + d.value, 0);
    const prevTotal = perOs.reduce((s, d) => s + d.prevVal, 0);
    const trendData = pivot.data.map((p) => {
      const o: Record<string, number | string> = { period: p.period as string };
      for (const k of os) o[k] = (p[k] as number) ?? 0;
      return o;
    });
    const totalSeries = trendData.map((p) => ({ period: p.period as string, value: os.reduce((s, k) => s + (Number(p[k]) || 0), 0) }));
    return {
      os, cfg, perOs, total, totalDelta: prevTotal ? total / prevTotal - 1 : 0, trendData, totalSeries,
      curPeriod: (complete.at(-1)?.period as string) ?? "", prevPeriod: (complete.at(-2)?.period as string) ?? "",
      metric: grain === "week" ? "WAU" : "MAU", deltaLabel: grain === "week" ? "WoW" : "MoM",
    };
  }, [data, grain, osSel, dropApril]);

  if (error) return <ErrorCard error={error} />;

  const rangeText = !view ? "" : isMonth
    ? `${monthLabel(view.curPeriod)} vs ${monthLabel(view.prevPeriod)}`
    : `${weekRangeLabel(view.curPeriod)} vs ${weekRangeLabel(view.prevPeriod)}`;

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
              Herond Browser product health, read top to bottom: north-star, what changed, the leading indicators behind it.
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
          {isMonth && (
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Data</span>
              <Toggle pressed={cleanBotSpike} onPressedChange={setCleanBotSpike} variant="outline" size="sm" className="gap-1.5 px-3 data-[state=on]:border-amber-500 data-[state=on]:bg-amber-500/15 data-[state=on]:text-amber-700">
                <Bug className="size-3.5" /> Clean bot spike
              </Toggle>
            </div>
          )}
        </div>
        <p className="mt-3 max-w-[88ch] text-xs leading-relaxed text-muted-foreground">
          {isMonth ? (
            <>Monthly view, the <strong>current month</strong> is the last <em>complete</em> calendar month (not a rolling 30 days). {dropApril ? <>April-2026 (desktop bot-spike) is <strong>removed</strong>, so MoM compares the last two clean months.</> : <>April-2026 is <strong>kept</strong>; toggle <strong>Clean bot spike</strong> to drop that anomaly month.</>}</>
          ) : (
            <>Weekly view, the <strong>current week</strong> is the last complete ISO week (Mon–Sun); the Mar–Apr bot-spike weeks are already excluded.</>
          )}
          {view && <> Comparison: <strong className="text-foreground">{rangeText}</strong>.</>}
        </p>
      </header>

      {!data || !view ? (
        <div className="mt-8 grid gap-4 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-xl" />)}</div>
      ) : (() => {
        const winLine = (curP: string, prevP: string) => isMonth
          ? `Window: current month = ${monthLabel(curP)}, compared to ${monthLabel(prevP)}.`
          : `Window: current week = ${weekRangeLabel(curP)}, compared to ${weekRangeLabel(prevP)}.`;
        // Pick last / prior point from a series, honouring the clean-bot-spike toggle.
        const pick = (pts: { period: string }[], key: string) => {
          const s = (dropApril ? pts.filter((p) => p.period !== APRIL) : pts)
            .map((p) => ({ period: p.period, value: Number((p as unknown as Record<string, number>)[key]) || 0 }));
          const value = s.at(-1)?.value ?? 0;
          const prev = s.at(-2)?.value ?? 0;
          return { s, value, delta: prev ? value / prev - 1 : 0, cur: s.at(-1)?.period ?? "", prevP: s.at(-2)?.period ?? "" };
        };
        const eng = pick(grain === "week" ? data.engaged : data.engagedMonthly, "engaged_minutes");
        // Engaged Attention is mobile-only for now (desktop engagement_time_msec is broken),
        // so the per-user figure divides by mobile (Android + iOS) active users, not all platforms.
        const engPivot = pivotSeries(grain === "week" ? data.weekly : data.monthly).data;
        const engLastRow = (dropApril ? engPivot.filter((p) => p.period !== APRIL) : engPivot).at(-1) ?? {};
        const mobileActive = Number((engLastRow as Record<string, number>)["Android"] ?? 0) + Number((engLastRow as Record<string, number>)["iOS"] ?? 0);
        const habit = grain === "week" ? pick(data.whuWeekly, "whu") : pick(data.mhuMonthly, "mhu");
        const habitTitle = grain === "week" ? "Weekly Habitual Users (≥3 days)" : "Monthly Habitual Users (≥10 days)";
        // New users per platform (grain-aware, honours the clean toggle + platform filter).
        const nuSeriesAll = grain === "week" ? data.newUsersOsWeekly : data.newUsersOsMonthly;
        const nuSeries = dropApril ? nuSeriesAll.filter((p) => p.period !== APRIL) : nuSeriesAll;
        const nuLast = nuSeries.at(-1);
        const nuPrevRow = nuSeries.at(-2);
        const nuVal = (row: typeof nuLast, o: Os) => Number((row as unknown as Record<string, number>)?.[o] ?? 0);
        const nuOs = view.os.map((o) => ({ os: o, value: nuVal(nuLast, o) })).sort((a, b) => b.value - a.value);
        const nuTotal = view.os.reduce((s, o) => s + nuVal(nuLast, o), 0);
        const nuPrev = view.os.reduce((s, o) => s + nuVal(nuPrevRow, o), 0);
        const nuDelta = nuPrev ? nuTotal / nuPrev - 1 : 0;
        const nuMax = Math.max(...nuOs.map((x) => x.value), 1);
        const nuCur = nuLast?.period ?? "";
        const nuPrevP = nuPrevRow?.period ?? "";
        const flow = data.wauFlowWeekly;
        const fl = flow.at(-1) ?? { period: "", retained: 0, churned: 0, resurrected: 0, new_active: 0 };
        const wauNow = fl.retained + fl.new_active + fl.resurrected;
        const wauPrev = fl.retained + fl.churned;
        const net = wauNow - wauPrev;
        const dlSeries = data.downloads.map((d) => ({ period: d.period, value: d.Android + d.iOS + d.Desktop }));
        const dlNow = data.downloads.at(-1);
        const dlPrevRow = data.downloads.at(-2);
        const dlTotal = dlSeries.at(-1)?.value ?? 0;
        const dlPrev = dlSeries.at(-2)?.value ?? 0;
        const dlMom = dlPrev ? dlTotal / dlPrev - 1 : 0;
        const dlCard = (k: "Android" | "iOS" | "Desktop") => {
          const cur = Number(dlNow?.[k] ?? 0);
          const prev = Number(dlPrevRow?.[k] ?? 0);
          return { cur, delta: prev ? cur / prev - 1 : 0, series: data.downloads.map((d) => ({ period: d.period, value: d[k] })) };
        };
        const dlA = dlCard("Android"), dlI = dlCard("iOS"), dlD = dlCard("Desktop");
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
          ? data.marketsMonthly.map((m) => {
              const base = cleanBotSpike ? m.mau_base : m.mau_prev;
              return { country: m.country, value: m.mau, delta: base ? m.mau / base - 1 : null };
            })
          : data.markets.map((m) => ({ country: m.country, value: m.wau, delta: m.wow as number | null }));
        const mqMax = mq[0]?.value ?? 1;
        // Per-platform stickiness = avg daily active ÷ latest-week WAU, ranked; respects the platform filter.
        const wkLast = pivotSeries(data.weekly).data.at(-1) ?? {};
        const stickOs = view.os
          .map((o) => {
            const wau = Number((wkLast as Record<string, number>)[o] ?? 0);
            const dau = Number((data.dauOs as unknown as Record<string, number>)[o] ?? 0);
            return { os: o, stick: wau ? dau / wau : 0 };
          })
          .sort((a, b) => b.stick - a.stick);
        const stickDau = view.os.reduce((s, o) => s + Number((data.dauOs as unknown as Record<string, number>)[o] ?? 0), 0);
        const stickWau = view.os.reduce((s, o) => s + Number((wkLast as Record<string, number>)[o] ?? 0), 0);
        const stickOverall = stickWau ? stickDau / stickWau : 0;
        const stickMax = Math.max(...stickOs.map((x) => x.stick), 0.0001);
        // Crash: rank tracked platforms by crash rate (highest first) + sortable version list.
        const crashOs = (view.os
          .map((o) => o === "Android" ? { os: o, cf: data.crash.android_cf } : o === "iOS" ? { os: o, cf: data.crash.ios_cf } : null)
          .filter(Boolean) as { os: Os; cf: number }[])
          .sort((a, b) => a.cf - b.cf);
        const worstCrashOs = crashOs[0]?.os;
        const crashVerFiltered = data.crashVersions.filter((v) => view.os.includes(v.platform as Os));
        const versionsSorted = crashSort === "rate"
          ? [...crashVerFiltered].sort((a, b) => a.cf - b.cf)
          : [...crashVerFiltered].sort((a, b) => b.au - a.au);
        const worstVer = crashVerFiltered.filter((v) => v.au >= 5000).sort((a, b) => a.cf - b.cf)[0];
        return (
          <>
            {/* North-star band */}
            <Section title="North-star" aside={<span className="text-sm text-muted-foreground">the numbers the whole team moves</span>}>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <MetricCard
                  title={`${isMonth ? "Monthly" : "Weekly"} Engaged Attention`}
                  info={<><p><strong>What.</strong> Total time users actively engaged with the browser.</p><p><strong>How.</strong> Sums GA4 <code>engagement_time_msec</code>. <strong>Mobile only (Android + iOS)</strong>, desktop is excluded for now: its <code>engagement_time_msec</code> is a cumulative/wall-clock value, not a per-interval delta, and over-counts ~100×. The small figure is total ÷ mobile active users.</p><p>{winLine(eng.cur, eng.prevP)}</p></>}
                  value={`${fmtCompact(eng.value / 60)} h`}
                  sub={mobileActive ? `≈ ${((eng.value / mobileActive) / 60).toFixed(1)} h / user` : undefined}
                  delta={eng.delta} deltaLabel={`${view.deltaLabel} · mobile`} ok={eng.delta >= 0}
                  spark={eng.s} grain={grain} sparkFmt={(n) => `${fmtCompact(n / 60)} h`}
                />
                <MetricCard
                  title={`Total ${view.metric}`}
                  info={<><p><strong>What.</strong> Distinct active users across the selected platforms, {view.metric} ({isMonth ? "Monthly" : "Weekly"} Active Users).</p><p><strong>How.</strong> De-duplicated per identity; the Platform filter scopes it.</p><p>{winLine(view.curPeriod, view.prevPeriod)}</p></>}
                  value={fmtNum(view.total)} delta={view.totalDelta} deltaLabel={view.deltaLabel} ok={view.totalDelta >= 0}
                  spark={view.totalSeries} grain={grain}
                />
                <MetricCard
                  title={habitTitle}
                  info={<><p><strong>What.</strong> Loyal users, your stickiest base.</p><p><strong>How.</strong> {grain === "week" ? "Distinct users with ≥3 active days inside the 7-day week." : "Distinct users with ≥10 active days inside the calendar month."}</p><p>{winLine(habit.cur, habit.prevP)}</p></>}
                  value={fmtNum(habit.value)} delta={habit.delta} deltaLabel={view.deltaLabel} ok={habit.delta >= 0}
                  spark={habit.s} grain={grain}
                />
                <MetricCard
                  title="Web3 audience" grain={grain} accent="#6633ff"
                  info={<><p><strong>What.</strong> Share of active browsers that visit web3 domains (DePIN, exchanges, DeFi).</p><p><strong>How.</strong> Distinct browsers hitting ≥1 web3 domain ÷ distinct browsers hitting ≥1 external domain, from <code>domain_view</code> (live since ~2026-06-30, an early signal, not grain-scoped).</p></>}
                  value={web3 ? `${web3.metrics.web3_pct}%` : "…"}
                  sub="of active browsers"
                  hint={web3 ? `${fmtNum(web3.metrics.web3_total)} web3 browsers` : undefined}
                />
              </div>
            </Section>

            {/* Web3 audience detail (from domain_view; early signal, not grain-scoped) */}
            {web3 && (() => {
              const catTotal = web3.category.reduce((s, c) => s + c.anons, 0) || 1;
              return (
                <Section title="Web3 audience" aside={<span className="text-sm text-muted-foreground">crypto-native browsers · from <code className="text-xs">domain_view</code> · early signal</span>}>
                  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <Kpi title="Web3 · daily" value={fmtNum(web3.metrics.web3_daily)} hint="distinct browsers / day" />
                    <Kpi title="Web3 · weekly" value={fmtNum(web3.metrics.web3_weekly)} hint="distinct browsers / 7d" />
                    <Kpi title="Web3 · monthly" value={fmtNum(web3.metrics.web3_monthly)} hint="distinct browsers / 30d" />
                    <Kpi title="Web3 · all-time" value={fmtNum(web3.metrics.web3_total)} hint={`${web3.metrics.web3_pct}% of external browsers`} />
                  </div>
                  <div className="mt-4 grid gap-4 lg:grid-cols-2">
                    <Card className="p-5">
                      <h3 className="text-sm font-semibold">What web3 users visit</h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">Share of web3 browsers by category</p>
                      <div className="mt-3 space-y-2.5">
                        {web3.category.map((c) => {
                          const share = c.anons / catTotal;
                          return (
                            <div key={c.category} className="flex items-center gap-3">
                              <span className="w-32 flex-none text-xs text-muted-foreground">{WEB3_CAT_LABEL[c.category] ?? c.category}</span>
                              <span className="h-4 flex-1 overflow-hidden rounded bg-muted"><span className="block h-full rounded" style={{ width: `${Math.max(2, share * 100)}%`, background: "#6633ff" }} /></span>
                              <span className="w-10 flex-none text-right text-xs font-semibold tabular-nums">{Math.round(share * 100)}%</span>
                            </div>
                          );
                        })}
                      </div>
                    </Card>
                    <Card className="p-5">
                      <h3 className="text-sm font-semibold">Daily web3 browsers</h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">distinct browsers hitting a web3 domain per day</p>
                      <ChartContainer config={{ web3_anon: { label: "Web3 browsers", color: "#6633ff" } }} className="mt-2 h-[190px] w-full">
                        <AreaChart data={web3.daily} margin={{ left: 4, right: 8, top: 8 }}>
                          <defs><linearGradient id="w3daily" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6633ff" stopOpacity={0.3} /><stop offset="100%" stopColor="#6633ff" stopOpacity={0.02} /></linearGradient></defs>
                          <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-muted" />
                          <XAxis dataKey="period" tickFormatter={(p) => String(p).slice(5)} tickLine={false} axisLine={false} className="text-xs" minTickGap={20} />
                          <YAxis tickFormatter={fmtCompact} tickLine={false} axisLine={false} width={36} className="text-xs" />
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Area type="monotone" dataKey="web3_anon" stroke="#6633ff" strokeWidth={2.2} fill="url(#w3daily)" />
                        </AreaChart>
                      </ChartContainer>
                    </Card>
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">Crypto-native slice of the audience, newly instrumented; small denominators, read as an early signal.</p>
                </Section>
              );
            })()}

            {/* Growth · what changed (decomposition + trend) */}
            <Section title="Growth · what changed" aside={<span className="text-sm text-muted-foreground">{isMonth ? "monthly active users" : "WAU flow · all platforms · WoW"}</span>}>
              {isMonth ? (
                <Card className="p-5">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                    Monthly Active Users (MAU)
                    <InfoTip><><p><strong>What.</strong> Distinct users active in the calendar month, all platforms.</p><p>{winLine(view.curPeriod, view.prevPeriod)}</p></></InfoTip>
                  </h3>
                  <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-2xl font-bold tabular-nums">{fmtNum(view.total)}</span>
                    <span className="text-sm text-muted-foreground">{monthLabel(view.curPeriod)}</span>
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">The per-user flow (new / resurrected / churned) is a <strong>weekly</strong> diagnostic, switch to <strong>Week</strong> for the decomposition; the monthly trend is below.{!cleanBotSpike && <> Heads-up: with April kept, MoM is measured against the bot-spike month, toggle <strong>Clean bot spike</strong> for a clean comparison.</>}</p>
                </Card>
              ) : (
                <Card className="p-5">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                    Weekly Active Users (WAU)
                    <InfoTip><><p><strong>What.</strong> Distinct users active this week, broken down by where each user came from.</p><p><strong>Identity.</strong> WAU = Retained + New + Resurrected. Net change vs last week = (New + Resurrected) − Churned.</p><p>All platforms, week over week.</p></></InfoTip>
                  </h3>
                  <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-2xl font-bold tabular-nums">{fmtNum(wauNow)}</span>
                    <span className={cn("text-sm font-semibold tabular-nums", net >= 0 ? "text-emerald-600" : "text-red-600")}>{net >= 0 ? "▲" : "▼"} {fmtNum(Math.abs(net))} vs last week</span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      { l: "Retained", v: fl.retained, key: "retained", c: "text-foreground", s: "", spk: "#64748b", tip: "Active last week AND this week, your stable core that carried over." },
                      { l: "New", v: fl.new_active, key: "new_active", c: "text-emerald-600", s: "+", spk: "#16c784", tip: "First-ever users this week (first seen within the last 10 weeks)." },
                      { l: "Resurrected", v: fl.resurrected, key: "resurrected", c: "text-emerald-600", s: "+", spk: "#16c784", tip: "Returned this week after being away ≥1 week, win-backs." },
                      { l: "Churned", v: fl.churned, key: "churned", c: "text-red-600", s: "−", spk: "#ef4444", tip: "Active last week but NOT this week, they dropped out. Shown to explain the change; not part of this week's total." },
                    ].map((x) => (
                      <div key={x.l} className="rounded-lg border p-3">
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">{x.l}<InfoTip>{x.tip}</InfoTip></div>
                        <div className={cn("mt-0.5 text-lg font-bold tabular-nums", x.c)}>{x.s}{fmtNum(x.v)}</div>
                        <Spark data={flow.map((p) => ({ period: p.period, value: (p as unknown as Record<string, number>)[x.key] }))} label={x.l} grain="week" color={x.spk} className="mt-1.5 h-8 w-full" />
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              <Card className="mt-4 p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold">{view.metric} trend · by platform</h3>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {view.os.map((p) => {
                      const on = !trendHidden.includes(p);
                      return (
                        <button
                          key={p}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setTrendHidden((h) => h.includes(p) ? h.filter((x) => x !== p) : [...h, p])}
                          className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors", on ? "bg-muted" : "text-muted-foreground opacity-55 hover:opacity-100")}
                        >
                          <OsIcon os={p} className="size-3.5" />{p}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <ChartContainer config={view.cfg} className="h-[280px] w-full">
                  <AreaChart data={view.trendData} margin={{ left: 4, right: 8, top: 8 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="period" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} tickFormatter={(v) => isMonth ? monthLabel(String(v)) : String(v)} />
                    <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v) => fmtCompact(v as number)} />
                    <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => { const k = String(p?.[0]?.payload?.period ?? ""); return isMonth ? monthLabel(k) : weekRangeLabel(k); }} />} />
                    {view.os.filter((p) => !trendHidden.includes(p)).map((p) => (
                      <Area key={p} type="monotone" dataKey={p} stackId="1" stroke={`var(--color-${p})`} fill={`var(--color-${p})`} fillOpacity={0.25} strokeWidth={2} />
                    ))}
                  </AreaChart>
                </ChartContainer>
                <p className="mt-2 text-xs text-muted-foreground">{grain === "week" ? "Recent complete weeks; the Mar–Apr 2026 bot-spike weeks are excluded." : dropApril ? "Monthly; the April-2026 anomaly month is removed." : "Monthly; April-2026 (desktop bot spike) is included, toggle Clean bot spike to drop it."} Click a platform above to show or hide it.</p>
              </Card>

              {/* Platform mix, decompose the total into its OS parts, kept inside Growth */}
              <div className="mt-4 grid gap-4 lg:grid-cols-3">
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
                        <span className="grid size-6 place-items-center rounded-md" style={{ background: `${d.hex}1f`, color: d.hex }}><OsIcon os={d.os} /></span>
                        <span className="text-sm font-semibold">{d.os}</span>
                        <span className="ml-auto text-xs text-muted-foreground tabular-nums">{((d.value / view.total) * 100).toFixed(1)}%</span>
                      </div>
                      <div className="mt-2 text-2xl font-bold tracking-tight tabular-nums">{fmtNum(d.value)}</div>
                      <div className="mt-1"><Delta value={d.wow} label={view.deltaLabel} /></div>
                      <Spark data={d.series} label={d.os} grain={grain} color={d.hex} />
                    </Card>
                  ))}
                </div>
              </div>
            </Section>

            {/* Leading indicators */}
            <Section title="Leading indicators" aside={<span className="text-sm text-muted-foreground">predict future {view.metric}</span>}>
              <div className="grid grid-cols-2 gap-4">
                <Card className="gap-0 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      {isMonth ? "New users / month" : "New users / week"}
                      <InfoTip><><p><strong>What.</strong> First-time users acquired in the period, top of the funnel.</p><p><strong>How.</strong> New users per platform from daily metrics (<code>is_new_user</code> on desktop, <code>first_open</code> on mobile); overall = the selected platforms combined, bars rank platforms (use the Platform filter to scope).</p><p>{winLine(nuCur, nuPrevP)}</p></></InfoTip>
                    </span>
                    <StatusPill ok={nuDelta >= 0} />
                  </div>
                  <div className="mt-1.5 text-3xl font-bold tracking-tight tabular-nums">{fmtNum(nuTotal)}</div>
                  <div className="mt-1.5"><Delta value={nuDelta} label={view.deltaLabel} /></div>
                  <div className="mt-4 space-y-2">
                    {nuOs.map((s) => (
                      <div key={s.os} className="flex items-center gap-2 text-sm">
                        <OsIcon os={s.os} className="size-3.5" />
                        <span className="w-16 shrink-0 text-xs text-muted-foreground">{s.os}</span>
                        <div className="h-2 flex-1 rounded-full bg-muted">
                          <div className="h-2 rounded-full" style={{ width: `${(s.value / nuMax) * 100}%`, background: OS_COLOR[s.os] }} />
                        </div>
                        <span className="w-14 shrink-0 text-right tabular-nums">{fmtNum(s.value)}</span>
                      </div>
                    ))}
                  </div>
                </Card>
                <Card className="gap-0 p-5">
                  <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Stickiness (DAU/WAU)
                    <InfoTip><><p><strong>What.</strong> Of weekly users, how many use Herond on a typical day, depth &amp; frequency.</p><p><strong>How.</strong> avg daily active ÷ weekly active, per platform. Overall = the selected platforms combined; the bars rank platforms so you can see the stickiest (use the Platform filter to scope).</p><p>DAU/<strong>WAU</strong> (not DAU/MAU), so it reads higher, 35–50% is healthy.</p></></InfoTip>
                  </span>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="text-3xl font-bold tracking-tight tabular-nums">{fmtPct(stickOverall)}</span>
                    <span className="text-xs font-medium text-muted-foreground">≈ {(stickOverall * 7).toFixed(1)} days / week</span>
                  </div>
                  <div className="mt-4 space-y-2">
                    {stickOs.map((s) => (
                      <div key={s.os} className="flex items-center gap-2 text-sm">
                        <OsIcon os={s.os} className="size-3.5" />
                        <span className="w-16 shrink-0 text-xs text-muted-foreground">{s.os}</span>
                        <div className="h-2 flex-1 rounded-full bg-muted">
                          <div className="h-2 rounded-full" style={{ width: `${(s.stick / stickMax) * 100}%`, background: OS_COLOR[s.os] }} />
                        </div>
                        <span className="w-12 shrink-0 text-right tabular-nums">{fmtPct(s.stick)}</span>
                      </div>
                    ))}
                  </div>
                </Card>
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
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={5} className="pt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Competitor browsers · Google Play · Android · Apr 2026</TableCell>
                    </TableRow>
                    {COMPETITORS.map((c) => (
                      <TableRow key={c.name} className="text-muted-foreground hover:bg-transparent">
                        <TableCell><span className="font-medium text-foreground/80">{c.name}</span>{c.note && <span className="ml-1.5 text-[10px]">({c.note})</span>}</TableCell>
                        <TableCell className="text-right">—</TableCell>
                        <TableCell className="text-right tabular-nums">{fmtPct(c.d1)}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmtPct(c.d7)}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmtPct(c.d30)}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="text-muted-foreground hover:bg-transparent">
                      <TableCell>Industry avg (mobile apps)</TableCell>
                      <TableCell className="text-right">—</TableCell>
                      <TableCell className="text-right tabular-nums">~25%</TableCell>
                      <TableCell className="text-right tabular-nums">~11%</TableCell>
                      <TableCell className="text-right tabular-nums">~6%</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
                <p className="mt-3 text-xs text-muted-foreground">D7 target ≥ {fmtPct0(TARGET.d7)}. Competitor rows = Google Play retention, all countries, Apr 2026 (third-party estimate), Android installs, so compare to our <strong>Android</strong> row; Chrome is the pre-installed Android default, so its curve is structurally higher. Our figures are all-platform matured cohorts (30–60d). macOS cohort is tiny (~84).</p>
              </Card>
            </Section>

            {/* Downloads & acquisition */}
            <Section title="Downloads &amp; acquisition" aside={<span className="flex items-center gap-2 text-sm text-muted-foreground"><Badge variant="secondary" className="font-semibold">Always monthly</Badge>installs · all platforms</span>}>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <MetricCard
                  title="Downloads / month"
                  info={<><p><strong>What.</strong> App-store + desktop installs per month.</p><p><strong>How.</strong> Android + iOS + desktop monthly installs. Acquisition, not engagement, unaffected by the bot spike, so April is always kept here.</p><p><strong>Always monthly</strong>, this section ignores the Week/Month period toggle: installs are reported per calendar month (store convention + weekly desktop ≈ 60/wk is too noisy).</p><p>{`Window: current month = ${monthLabel(dlSeries.at(-1)?.period ?? "")}, compared to ${monthLabel(dlSeries.at(-2)?.period ?? "")}.`}</p></>}
                  value={fmtNum(dlTotal)} delta={dlMom} deltaLabel="MoM" ok={dlMom >= 0}
                  spark={dlSeries} grain="month"
                />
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
                          <div className={cn("mt-1.5 flex items-center gap-1.5 text-sm font-medium", m.cf >= TARGET.crashFree ? "text-emerald-600" : "text-amber-600")}>
                            crash rate {fmtPct(1 - m.cf)}
                            {o === worstCrashOs && crashOs.length > 1 && <span className="rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-red-600">highest</span>}
                          </div>
                          <div className="mt-1 text-xs text-muted-foreground tabular-nums">{fmtNum(m.cu)} users · {fmtNum(m.ce)} events</div>
                        </>
                      ) : (
                        <><div className="mt-1.5 text-2xl font-semibold text-muted-foreground">—</div><div className="mt-1.5 text-sm text-muted-foreground">desktop crash not tracked yet</div></>
                      )}
                    </Card>
                  );
                })}
              </div>
              {crashOs.length > 0 && (
                <p className="mt-3 text-xs text-muted-foreground">Highest crash rate: {crashOs.map((c) => `${c.os} ${fmtPct(1 - c.cf)}`).join("  ›  ")}. Windows &amp; macOS not tracked yet, see <code>tickets/DESKTOP_CRASH_TRACKING.md</code>.</p>
              )}
              {worstVer && (
                <div className="mt-4 rounded-lg border-l-[3px] border-l-amber-500 bg-amber-500/10 px-4 py-3">
                  <p className="text-sm"><span className="font-bold">⚠ Watch this release.</span> v{worstVer.app_version} on <strong>{worstVer.platform}</strong> is only {fmtPct(worstVer.cf)} crash-free, {fmtNum(worstVer.cu)} of {fmtNum(worstVer.au)} users crashed ({fmtNum(worstVer.ce)} events), far below the ~99% of other builds.</p>
                </div>
              )}
              <Card className="mt-4 p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold">App versions <span className="font-normal text-muted-foreground">· mobile · 30-day</span></h3>
                  <ToggleGroup type="single" value={crashSort} onValueChange={(v) => v && setCrashSort(v as "users" | "rate")} variant="outline" size="sm">
                    <ToggleGroupItem value="users" className="px-3">Active users</ToggleGroupItem>
                    <ToggleGroupItem value="rate" className="px-3">Crash rate</ToggleGroupItem>
                  </ToggleGroup>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Version</TableHead>
                      <TableHead>Platform</TableHead>
                      <TableHead className="text-right">Active users</TableHead>
                      <TableHead className="text-right">Crash-free</TableHead>
                      <TableHead className="text-right">Crash rate</TableHead>
                      <TableHead className="text-right">Events</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {versionsSorted.map((v, i) => (
                      <TableRow key={`${v.platform}-${v.app_version}`} className={cn(crashSort === "rate" && i === 0 && v.cf < TARGET.crashFree && "bg-amber-500/10")}>
                        <TableCell className="font-medium">v{v.app_version}{crashSort === "rate" && i === 0 && v.cf < TARGET.crashFree && <span className="ml-1.5 rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-red-600">worst</span>}</TableCell>
                        <TableCell><span className="flex items-center gap-1.5 text-muted-foreground">{(v.platform === "Android" || v.platform === "iOS") && <OsIcon os={v.platform} className="size-3.5" />}{v.platform}</span></TableCell>
                        <TableCell className="text-right tabular-nums text-muted-foreground">{fmtNum(v.au)}</TableCell>
                        <TableCell className={cn("text-right font-medium tabular-nums", v.cf >= TARGET.crashFree ? "text-emerald-600" : "text-amber-600")}>{fmtPct(v.cf)}</TableCell>
                        <TableCell className="text-right tabular-nums">{fmtPct(1 - v.cf)}</TableCell>
                        <TableCell className="text-right tabular-nums text-muted-foreground">{fmtNum(v.ce)}</TableCell>
                      </TableRow>
                    ))}
                    {versionsSorted.length === 0 && (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={6} className="py-6 text-center text-sm text-muted-foreground">Crash data is mobile only, select Android or iOS in the Platform filter.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
                <p className="mt-3 text-xs text-muted-foreground">Below the {fmtPct0(TARGET.crashFree)} target is amber; switch to <strong>Crash rate</strong> to surface the worst release (≥200 users/platform). Rows are split by platform and follow the Platform filter. <code>app_exception</code> gives the rate &amp; version, not the stack trace, root-cause needs Crashlytics export.</p>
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
                      {m.delta !== null
                        ? <span className={cn("w-16 shrink-0 text-right text-sm font-semibold tabular-nums", m.delta >= 0 ? "text-emerald-600" : "text-red-600")}>{m.delta >= 0 ? "▲" : "▼"}{fmtPct(Math.abs(m.delta))}</span>
                        : <span className="w-16 shrink-0" />}
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs text-muted-foreground">{isMonth
                  ? `Monthly active users by market, MoM ${cleanBotSpike ? "vs the prior clean month (April removed)" : "vs the previous month (April kept)"}. Reach is concentrated, Indonesia + India ≈ 40%.`
                  : "Every top market is flat-to-shrinking WoW, reach is concentrated (Indonesia + India ≈ 40%) but not growing; a reactivation lever, not just acquisition."}</p>
              </Card>
            </Section>

            {/* Actions */}
            <Section title="What to do next">
              <div className="grid gap-4 lg:grid-cols-3">
                {[
                  { tone: "text-red-600", head: "🔴 Fix first", items: ["Hotfix v2.6.6 on Android, 88.6% crash-free, Android-only (iOS fine)", "D7 retention ~7%, far below Brave 38% / Edge 19%; fix first-week activation", "Desktop engagement_time_msec over-counts ~100×, tickets/ENGAGEMENT_TIME_MSEC_FIX.md"] },
                  { tone: "text-amber-600", head: "🟡 Invest in", items: ["Retain new Android users, high acquisition, fast week-1 drop-off", "Stabilize desktop device_id, churn/refill inflates new & resurrected", "Turn on Windows/macOS crash tracking, tickets/DESKTOP_CRASH_TRACKING.md"] },
                  { tone: "text-emerald-600", head: "🟢 Protect", items: ["Resurrection engine (~4.2K/wk return)", "iOS crash-free (99%)", "Engaged attention (mobile)"] },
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
                <li><strong className="text-foreground">Periods</strong>, Week = last complete ISO week (Mon–Sun), WoW vs the week before. Month = last complete calendar month (e.g. {view.curPeriod && monthLabel(view.curPeriod)}), <em>not</em> a rolling 30 days; MoM vs the prior month. Hover any metric&rsquo;s <span className="font-medium">(i)</span> for its exact window.</li>
                <li><strong className="text-foreground">North-star</strong>, Engaged Attention sums <code>engagement_time_msec</code>, <strong>mobile only (Android + iOS)</strong> for now. Desktop is temporarily excluded: its <code>engagement_time_msec</code> is cumulative/wall-clock (one event can report days of time) rather than a per-interval delta, which over-counts ~100×, fix tracked in <code>tickets/ENGAGEMENT_TIME_MSEC_FIX.md</code>. A full company NSM also needs ad-revenue events to express it in $.</li>
                <li><strong className="text-foreground">WAU flow</strong>, new = first-seen in 10 weeks; resurrected = returned after ≥1 week away; computed per-user across consecutive weeks. All platforms, WoW.</li>
                <li><strong className="text-foreground">Bot spike</strong>, April-2026 was a desktop-only bot spike. Weekly views already exclude the spike weeks; in monthly views April is <strong>kept by default</strong> and removed by the <strong>Clean bot spike</strong> toggle (which then compares against the prior clean month).</li>
                <li><strong className="text-foreground">Browser scope</strong>, this tab is the Herond Browser product; the in-browser Wallet feature has its own tab. Organic only; queried client-side from parquet via DuckDB-WASM.</li>
              </ul>
            </Section>
          </>
        );
      })()}
    </main>
  );
}
