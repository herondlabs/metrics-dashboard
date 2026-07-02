"use client";

import { useMemo, useState } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Label,
  Line, LineChart, Pie, PieChart, XAxis, YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { MetricCard } from "@/components/metric";
import { Section, ErrorCard, fmtNum, fmtCompact, fmtPctRaw, monthLabel, weekRangeLabel } from "@/components/dash";
import { useHerondPoint, pivotActions, type NamedCount } from "@/lib/herondpoint";

const PIE = ["#3373f6", "#6633ff", "#16c784", "#f59e0b", "#0094c7", "#e0264f", "#a855f7"];

// A labelled action → friendly name for the earn-mix chart.
const ACTION_LABEL: Record<string, string> = {
  complete_daily_checkin: "Check-in",
  complete_browse_cycle: "Browse cycle",
  claim_quest: "Quest",
  claim_lottery_ticket: "Lottery",
};

function PieBlock({ title, info, data, unit }: { title: string; info?: string; data: NamedCount[]; unit: string }) {
  const cfg: ChartConfig = {};
  data.forEach((d, i) => (cfg[d.name] = { label: d.name, color: PIE[i % PIE.length] }));
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <Card className="gap-0 p-5">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{title}</div>
      {info && <div className="mt-0.5 text-xs text-muted-foreground/80">{info}</div>}
      <ChartContainer config={cfg} className="mx-auto mt-2 aspect-square h-[220px]">
        <PieChart>
          <ChartTooltip cursor={false} content={<ChartTooltipContent nameKey="name" />} />
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={52} strokeWidth={3}>
            {data.map((d, i) => <Cell key={d.name} fill={PIE[i % PIE.length]} />)}
            <Label content={({ viewBox }) => viewBox && "cx" in viewBox ? (
              <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                <tspan x={viewBox.cx} y={viewBox.cy} className="fill-foreground text-2xl font-bold">{fmtCompact(total)}</tspan>
                <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 20} className="fill-muted-foreground text-xs">{unit}</tspan>
              </text>
            ) : null} />
          </Pie>
          <ChartLegend content={<ChartLegendContent nameKey="name" />} className="mt-1 flex-wrap" />
        </PieChart>
      </ChartContainer>
    </Card>
  );
}

function NotTracked({ title, why }: { title: string; why: string }) {
  return (
    <Card className="gap-0 border-dashed p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{title}</span>
        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">not tracked</span>
      </div>
      <div className="mt-1.5 text-3xl font-bold tracking-tight text-muted-foreground/40">—</div>
      <div className="mt-1.5 text-sm text-muted-foreground">{why}</div>
    </Card>
  );
}

type Grain = "week" | "month" | "all";

export default function Page() {
  const { data, error } = useHerondPoint();
  const [grain, setGrain] = useState<Grain>("week");
  const isWeek = grain === "week";

  const view = useMemo(() => {
    if (!data) return null;
    const series = isWeek ? data.weekly : data.monthly;
    const last = series.at(-1), prev = series.at(-2);
    const delta = prev?.active_earners ? (last!.active_earners / prev.active_earners - 1) : 0;
    const deltaLabel = isWeek ? "WoW" : "MoM";
    const fmtPeriod = (p: string) => (isWeek ? weekRangeLabel(p) : monthLabel(p));
    const tick = (p: string) => (isWeek ? weekRangeLabel(p).split("–")[0].trim() : monthLabel(p).replace(/ \d{4}$/, ""));
    const d1 = data.streak.find((s) => s.day_in_cycle === 1)?.checkins ?? 0;
    const d7 = data.streak.find((s) => s.day_in_cycle === 7)?.checkins ?? 0;
    const streakKeep = d1 ? d7 / d1 : 0;
    const { data: mix, actions } = pivotActions(data.actions);
    return { series, last, prev, delta, deltaLabel, fmtPeriod, tick, d1, d7, streakKeep, mix, actions };
  }, [data, isWeek]);

  if (error) return <ErrorCard error={error} />;

  return (
    <main className="mx-auto max-w-[1180px] px-6 pb-24">
      <header className="border-b py-8">
        <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
          <span className="h-0.5 w-5 rounded bg-primary" /> Herond Analytics · Internal
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Herond Point</h1>
            <p className="mt-2 max-w-[62ch] text-muted-foreground">Browse-to-earn rewards health.</p>
          </div>
          {data && <Badge variant="secondary" className="gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />as of {data.asOf}</Badge>}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Period</span>
          <ToggleGroup type="single" value={grain} onValueChange={(v) => v && setGrain(v as Grain)} variant="outline" size="sm">
            <ToggleGroupItem value="week" className="px-3">Week</ToggleGroupItem>
            <ToggleGroupItem value="month" className="px-3">Month</ToggleGroupItem>
            <ToggleGroupItem value="all" className="px-3">12 mo</ToggleGroupItem>
          </ToggleGroup>
        </div>
        <p className="mt-3 max-w-[92ch] text-xs leading-relaxed text-muted-foreground">
          {isWeek ? "Weekly view: north-star and growth re-scope to weekly active earners (WoW)."
                  : "Monthly view: north-star and growth re-scope to monthly active earners (MoM)."}
          {" "}Breakdowns below stay on a 30-day / by-cycle window. Hover any <span className="font-medium">(i)</span> for the definition and caveats.
        </p>
      </header>

      {!data || !view ? (
        <div className="mt-8 grid gap-4 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-xl" />)}</div>
      ) : (
        <>
          {/* NORTH-STAR */}
          <Section title="North-star">
            <div className="grid gap-4 sm:grid-cols-3">
              <MetricCard grain={grain} title="Active earners" sub={`${isWeek ? "this week" : "this month"} · floor`}
                info={<><p>Distinct logged-in <code>user_id</code> with ≥1 Herond Point event in the {isWeek ? "current week" : "current month"}.</p><p className="mt-1">A floor: many HP events carry no user_id, so true earners are higher.</p></>}
                value={fmtNum(view.last?.active_earners ?? 0)} delta={view.delta} deltaLabel={view.deltaLabel}
                spark={view.series.map((r) => ({ period: r.period, value: r.active_earners }))} />
              <MetricCard grain={grain} title="Earn actions" sub="30d"
                info="Successful daily check-ins + browse cycles + quest claims + lottery tickets (last 30 days)."
                value={fmtNum(data.kpi.earn_actions)}
                spark={view.series.map((r) => ({ period: r.period, value: r.hp_events }))} sparkFmt={fmtCompact} />
              <MetricCard grain={grain} title="Quest claim success"
                info="Successful claim_quest ÷ all claim_quest (last 30 days). The core earn mechanic. Healthy when high."
                value={fmtPctRaw(data.kpi.quest_claim_rate)} ok={data.kpi.quest_claim_rate >= 90}
                hint="mechanic works" />
            </div>
          </Section>

          {/* GROWTH, WHAT CHANGED */}
          <Section title="Growth · what changed"
            aside={<span className="inline-flex items-center gap-2 text-sm text-muted-foreground">{isWeek ? "Weekly" : "Monthly"} active earners <span className="font-semibold tabular-nums text-foreground">{fmtNum(view.prev?.active_earners ?? 0)} → {fmtNum(view.last?.active_earners ?? 0)}</span></span>}>
            <Card className="p-5">
              <div className="mb-1 text-sm text-muted-foreground">
                {isWeek
                  ? <>A sharp late-June inflection: earners sat near ~100/week for weeks, then jumped. Read with care: the last week is partial and new session tracking went live mid-June.</>
                  : <>Monthly earners are climbing since launch (May → Jul). The current month is partial and partly reflects new session tracking that went live mid-June.</>}
              </div>
              <ChartContainer config={{ active_earners: { label: "Active earners", color: "#6633ff" } }} className="h-[260px] w-full">
                <AreaChart data={view.series} margin={{ left: 4, right: 8, top: 8 }}>
                  <defs>
                    <linearGradient id="hpFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-active_earners)" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="var(--color-active_earners)" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="period" tickFormatter={view.tick} tickLine={false} axisLine={false} className="text-xs" minTickGap={16} />
                  <YAxis tickFormatter={fmtCompact} tickLine={false} axisLine={false} width={38} className="text-xs" />
                  <ChartTooltip content={<ChartTooltipContent labelFormatter={(v) => view.fmtPeriod(String(v))} />} />
                  <Area type="monotone" dataKey="active_earners" stroke="var(--color-active_earners)" strokeWidth={2.4} fill="url(#hpFill)" />
                </AreaChart>
              </ChartContainer>
            </Card>
          </Section>

          {/* LEADING INDICATORS */}
          <Section title="Leading indicators">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <MetricCard grain="week" title="Check-in habit (D7 ÷ D1)"
                info="Check-ins on day 7 of the cycle ÷ day 1. Most earners never build a streak; the habit collapses after day 1."
                value={fmtPctRaw(view.streakKeep * 100)} sub={`${fmtNum(view.d7)} / ${fmtNum(view.d1)}`}
                ok={view.streakKeep >= 0.3} hint="habit weak" />
              <MetricCard grain="week" title="Median session" info="Median hp_session_duration_sec on end_hp_session (30d)."
                value={fmtNum(data.kpi.median_session_sec)} sub="sec" hint="shallow" />
              <MetricCard grain="week" title="Daily check-ins" info="Successful complete_daily_checkin (30d)."
                value={fmtNum(data.kpi.daily_checkins)} hint="retention hook" />
              <MetricCard grain="week" title="Browse cycles" info="Successful complete_browse_cycle, passive earn while browsing (30d)."
                value={fmtNum(data.kpi.browse_cycles)} hint="passive earn" />
            </div>
            <Card className="mt-4 p-5">
              <div className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">Check-in streak decay (by day in cycle)</div>
              <ChartContainer config={{ checkins: { label: "Check-ins", color: "#3373f6" } }} className="h-[200px] w-full">
                <BarChart data={data.streak} margin={{ left: 4, right: 8, top: 8 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="day_in_cycle" tickFormatter={(d) => `D${d}`} tickLine={false} axisLine={false} className="text-xs" />
                  <YAxis tickFormatter={fmtCompact} tickLine={false} axisLine={false} width={38} className="text-xs" />
                  <ChartTooltip content={<ChartTooltipContent labelFormatter={(v) => `Day ${v} of cycle`} />} />
                  <Bar dataKey="checkins" fill="var(--color-checkins)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </Card>
          </Section>

          {/* ACQUISITION BY PLATFORM */}
          <Section title="Acquisition by platform" aside={<span className="text-sm text-muted-foreground">where earners come from</span>}>
            <div className="grid gap-4 sm:grid-cols-2">
              <PieBlock title="Earners by platform" unit="earners"
                info="Distinct HP earners by platform (30d). HP skews to desktop, opposite the Android-heavy install base."
                data={data.platform.map((p) => ({ name: p.platform, value: p.earners }))} />
              <PieBlock title="Session entry surface" unit="sessions"
                info="Where HP sessions start (start_hp_session entry_source · surface)."
                data={data.entry} />
            </div>
          </Section>

          {/* HEROND POINT SPECIFICS */}
          <Section title="The earn loop">
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="gap-0 p-5">
                <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Quest funnel</div>
                <div className="mt-0.5 text-xs text-muted-foreground/80">card click, complete, claim (claim over-fires, see note)</div>
                <ChartContainer config={{ events: { label: "Events", color: "#6633ff" } }} className="mt-2 h-[220px] w-full">
                  <BarChart data={data.questFunnel} layout="vertical" margin={{ left: 8, right: 24 }}>
                    <XAxis type="number" tickFormatter={fmtCompact} tickLine={false} axisLine={false} className="text-xs" />
                    <YAxis type="category" dataKey="step" width={110} tickLine={false} axisLine={false} className="text-xs" />
                    <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                    <Bar dataKey="events" fill="var(--color-events)" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ChartContainer>
              </Card>
              <PieBlock title="Quest → where it sends users" unit="clicks"
                info="Destination of quest-card clicks. Wallet is #1 → HP is doing its Web3 handoff job."
                data={data.questDest} />
              <Card className="gap-0 p-5 lg:col-span-1">
                <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Earn mix over time</div>
                <div className="mt-0.5 text-xs text-muted-foreground/80">successful earn actions per day, by type</div>
                <ChartContainer
                  config={Object.fromEntries(view.actions.map((a, i) => [a, { label: ACTION_LABEL[a] ?? a, color: PIE[i % PIE.length] }]))}
                  className="mt-2 h-[220px] w-full">
                  <LineChart data={view.mix} margin={{ left: 4, right: 8, top: 8 }}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="period" tickFormatter={(v) => String(v).slice(5)} tickLine={false} axisLine={false} className="text-xs" minTickGap={24} />
                    <YAxis tickFormatter={fmtCompact} tickLine={false} axisLine={false} width={38} className="text-xs" />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <ChartLegend content={<ChartLegendContent />} />
                    {view.actions.map((a, i) => <Line key={a} type="monotone" dataKey={a} stroke={PIE[i % PIE.length]} strokeWidth={2} dot={false} />)}
                  </LineChart>
                </ChartContainer>
              </Card>
              <PieBlock title="Session end reason" unit="sessions"
                info="Why HP sessions end. ~96% tab-switch → earning is incidental to browsing, not a destination."
                data={data.endReason} />
            </div>

            {/* Not-tracked, close the loop honestly */}
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <NotTracked title="Earner retention (W1–W4)" why="hp_session_id is a constant and user_id is missing, so earner cohorts cannot be built yet." />
              <NotTracked title="Points redeemed" why="Redeem/spend has no event; ledger lives in the product backend." />
              <NotTracked title="Referral loop" why={`claim_ref_code shows ${fmtNum(data.kpi.referral_ok)}/${fmtNum(data.kpi.referral_attempts)}, but the "fail" is a mislabeled status/reason, not an API failure.`} />
            </div>
          </Section>
        </>
      )}
    </main>
  );
}
