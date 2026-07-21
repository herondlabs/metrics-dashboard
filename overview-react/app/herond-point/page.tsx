"use client";

import { useMemo, useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent,
} from "@/components/ui/chart";
import { MetricCard } from "@/components/metric";
import { Section, ErrorCard, fmtNum, fmtCompact, fmtPctRaw, monthLabel, weekRangeLabel } from "@/components/dash";
import { useHerondPoint, pivotActions, type NamedCount, type EventRow } from "@/lib/herondpoint";

const PIE = ["#3373f6", "#6633ff", "#16c784", "#f59e0b", "#0094c7", "#e0264f", "#a855f7"];
const ACTION_LABEL: Record<string, string> = {
  complete_daily_checkin: "Check-in", complete_browse_cycle: "Browse cycle", claim_quest: "Quest", claim_lottery_ticket: "Lottery",
};
// Friendly names for the raw click_quest_card `destination` enum.
const QUEST_DEST_LABEL: Record<string, string> = {
  wallet: "Herond Wallet", external_oauth: "Connect account", browser_settings: "Browser settings", in_app: "In-app action",
};
// Friendly names for the raw hp session end-reason enum.
const SESSION_END_LABEL: Record<string, string> = {
  tab_switch_away: "Switched tab away", browser_close: "Browser closed", inactivity_timeout: "Inactivity timeout",
};

// ---- placeholder for an un-instrumented metric (with the event/source needed) ----
function NotTracked({ title, need, big = false }: { title: string; need: string; big?: boolean }) {
  return (
    <Card className="gap-0 border-dashed p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{title}</span>
        <span className="rounded-full bg-amber-500/12 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-600">not tracked</span>
      </div>
      <div className={(big ? "text-3xl" : "text-2xl") + " mt-1.5 font-bold tracking-tight text-muted-foreground/40"}>—</div>
      <div className="mt-1.5 text-xs leading-relaxed text-muted-foreground">Needs: {need}</div>
    </Card>
  );
}

// ---- placeholder whose data LIVES in the herond-points Postgres (schema `point`); it just
//      needs the pipeline + query wired. `src` names the exact table · column · aggregation.
//      See HP_DASHBOARD_DB_SPEC.md for the full field map. ----
function BackendStat({ label, hint, src, tag = "point DB", big = false }: {
  label: string; hint: string; src?: string; tag?: string; big?: boolean;
}) {
  return (
    <Card className="gap-0 border-dashed border-primary/25 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
        <span className="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-primary">{tag}</span>
      </div>
      <div className={(big ? "text-3xl" : "text-2xl") + " mt-1.5 font-bold text-muted-foreground/40"}>—</div>
      <div className="mt-1 text-[11px] leading-snug text-muted-foreground">{hint}</div>
      {src && <div className="mt-2 rounded-md bg-primary/[0.06] px-2 py-1 font-mono text-[10px] leading-snug text-primary/90">{src}</div>}
    </Card>
  );
}

// ---- leaderboard placeholder mirroring the prototype's table shape (backend ledger) ----
function LeaderboardPlaceholder() {
  return (
    <Card className="gap-0 overflow-hidden border-dashed p-0">
      <div className="flex items-center justify-between gap-2 border-b border-dashed px-4 py-3">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Top accounts by HP balance</span>
        <span className="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-primary">point DB</span>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-[10.5px] uppercase tracking-wide text-muted-foreground">
            <th className="px-3 py-2 text-left font-semibold">#</th>
            <th className="px-3 py-2 text-left font-semibold">herond.id</th>
            <th className="px-3 py-2 text-right font-semibold">HP balance</th>
            <th className="px-3 py-2 text-right font-semibold">Quests</th>
            <th className="px-3 py-2 text-right font-semibold">HP earned</th>
          </tr>
        </thead>
        <tbody>
          {[0, 1, 2, 3, 4].map((i) => (
            <tr key={i} className="border-b last:border-0">
              <td className="px-3 py-2.5 tabular-nums text-muted-foreground/40">{i + 1}</td>
              <td className="px-3 py-2.5"><span className="inline-block h-3 w-24 rounded bg-muted" /></td>
              <td className="px-3 py-2.5 text-right"><span className="inline-block h-3 w-16 rounded bg-muted" /></td>
              <td className="px-3 py-2.5 text-right"><span className="inline-block h-3 w-8 rounded bg-muted" /></td>
              <td className="px-3 py-2.5 text-right"><span className="inline-block h-3 w-14 rounded bg-muted" /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="border-t border-dashed px-4 py-2.5 font-mono text-[10.5px] leading-relaxed text-primary/90">point.point_balances (current_balance) join point.users (herond_id) · Quests ← point.user_mission_progress · HP earned ← point.point_transactions (Earn). Internal-only.</div>
    </Card>
  );
}

// Ranked horizontal composition (replaces cramped donuts for raw-enum distributions).
// `data` is expected pre-sorted desc; width encodes share of total.
function BarList({ title, info, data, unit, labelMap }: {
  title: string; info?: string; data: NamedCount[]; unit: string; labelMap?: Record<string, string>;
}) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  return (
    <Card className="gap-0 p-5">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{title}</div>
      {info && <div className="mt-0.5 text-xs text-muted-foreground/80">{info}</div>}
      <div className="mt-3 flex flex-col">
        {data.map((d, i) => {
          const share = d.value / total;
          return (
            <div key={d.name} className={"flex items-center gap-3 py-2.5" + (i > 0 ? " border-t" : "")}>
              <span className="flex w-40 flex-none items-center gap-2 text-sm">
                <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: PIE[i % PIE.length] }} />
                <span className="truncate">{labelMap?.[d.name] ?? d.name}</span>
              </span>
              <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                <span className="block h-full rounded-full" style={{ width: `${Math.max(2, share * 100)}%`, background: PIE[i % PIE.length] }} />
              </span>
              <span className="w-14 flex-none text-right text-sm font-semibold tabular-nums">{fmtCompact(d.value)}</span>
              <span className="w-11 flex-none text-right text-xs tabular-nums text-muted-foreground">{Math.round(share * 100)}%</span>
            </div>
          );
        })}
      </div>
      <div className="mt-3 text-[11px] text-muted-foreground">{fmtNum(total)} {unit} total</div>
    </Card>
  );
}

// ---- a single funnel step (real count) or a not-tracked step (dashed) ----
function FunnelStep({ name, side, count, frac, conv, tracked }: {
  name: string; side: string; count?: number; frac: number; conv?: string; tracked: boolean;
}) {
  return (
    <div className="mb-2.5">
      <div className="flex items-baseline gap-2">
        <span className="text-[13px] font-semibold">{name} <span className="text-[11px] font-normal text-muted-foreground">{side}</span></span>
        {!tracked && <span className="rounded-full bg-amber-500/12 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-600">not tracked</span>}
        <span className="ml-auto text-[13px] font-bold tabular-nums">{tracked ? fmtNum(count ?? 0) : "—"}</span>
        {conv && <span className="w-12 text-right text-[11px] font-semibold tabular-nums text-muted-foreground">{conv}</span>}
      </div>
      <div className="mt-1 h-[26px] overflow-hidden rounded-lg bg-muted">
        <div className={"h-full rounded-lg " + (tracked ? "" : "border border-dashed border-amber-400/50")}
          style={{ width: `${Math.max(tracked ? 2 : 100, frac * 100)}%`, background: tracked ? "linear-gradient(90deg,#3373f6,#6633ff)" : "repeating-linear-gradient(135deg,rgba(245,158,11,.10),rgba(245,158,11,.10) 8px,rgba(245,158,11,.18) 8px,rgba(245,158,11,.18) 16px)" }} />
      </div>
    </div>
  );
}

function EngageTile({ label, participants, events, evPerP, color, earners, upcoming, src }: {
  label: string; participants?: number; events?: number; evPerP?: number; color: string; earners: number; upcoming?: boolean; src?: string;
}) {
  if (upcoming) return (
    <Card className="gap-0 border-dashed border-primary/25 p-4"><div className="flex items-center gap-2 text-[13px] font-semibold"><span className="h-2 w-2 rounded-full" style={{ background: color }} />{label}</div>
      <div className="mt-2 text-2xl font-bold text-muted-foreground/40">—</div><div className="text-[11px] text-muted-foreground">{src ? "backend only · wire it" : "not live yet"}</div>
      {src && <div className="mt-2 rounded-md bg-primary/[0.06] px-2 py-1 font-mono text-[10px] leading-snug text-primary/90">{src}</div>}</Card>
  );
  const share = earners > 0 ? Math.min(1, (participants ?? 0) / earners) : 0;
  return (
    <Card className="gap-0 p-4">
      <div className="flex items-center gap-2 text-[13px] font-semibold"><span className="h-2 w-2 rounded-full" style={{ background: color }} />{label}</div>
      <div className="mt-2 flex gap-5">
        <div><div className="text-lg font-bold tabular-nums">{fmtNum(participants ?? 0)}</div><div className="text-[10.5px] text-muted-foreground">participants</div></div>
        <div><div className="text-lg font-bold tabular-nums" style={{ color }}>{fmtPctRaw(share * 100)}</div><div className="text-[10.5px] text-muted-foreground">of earners</div></div>
      </div>
      <div className="mt-2.5 h-1.5 overflow-hidden rounded bg-muted"><div className="h-full rounded" style={{ width: `${share * 100}%`, background: color }} /></div>
      <div className="mt-1.5 text-[10.5px] text-muted-foreground/80 tabular-nums">{(evPerP ?? 0).toFixed(1)}/user · {fmtNum(events ?? 0)} events</div>
    </Card>
  );
}

function ForkCol({ title, desc, tone, chip }: { title: string; desc: string; tone: "warn" | "blue" | "good"; chip?: string }) {
  const c = tone === "warn" ? "#f59e0b" : tone === "good" ? "#16c784" : "#3373f6";
  return (
    <div>
      <div className="flex items-center gap-2 text-[12px] font-semibold"><span className="h-2 w-2 rounded-full" style={{ background: c }} />{title}</div>
      <div className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{desc}</div>
      {chip && <span className="mt-2 inline-block rounded-full bg-amber-500/12 px-2 py-0.5 text-[9px] font-bold uppercase text-amber-600">{chip}</span>}
    </div>
  );
}

type Lens = "growth" | "product";
type Grain = "week" | "month" | "all";

export default function Page() {
  const { data, error } = useHerondPoint();
  const [grain, setGrain] = useState<Grain>("week");
  const [lens, setLens] = useState<Lens>("growth");
  const isWeek = grain === "week";

  const view = useMemo(() => {
    if (!data) return null;
    const series = isWeek ? data.weekly : data.monthly;
    const last = series.at(-1), prev = series.at(-2);
    const delta = prev?.active_earners ? (last!.active_earners / prev.active_earners - 1) : 0;
    const earners = last?.active_earners ?? 0;
    const ev = (name: string): EventRow | undefined => data.events.find((e) => e.event_name === name);
    const d1 = data.streak.find((s) => s.day_in_cycle === 1)?.checkins ?? 0;
    const d7 = data.streak.find((s) => s.day_in_cycle === 7)?.checkins ?? 0;
    const { data: mix, actions } = pivotActions(data.actions);
    return { series, last, prev, delta, deltaLabel: isWeek ? "WoW" : "MoM", earners, ev, d1, d7, mix, actions,
      tick: (p: string) => (isWeek ? weekRangeLabel(p).split("–")[0].trim() : monthLabel(p).replace(/ \d{4}$/, "")),
      fmtPeriod: (p: string) => (isWeek ? weekRangeLabel(p) : monthLabel(p)) };
  }, [data, isWeek]);

  if (error) return <ErrorCard error={error} />;

  return (
    <main className="mx-auto max-w-[1180px] px-6 pb-24">
      <header className="border-b py-8">
        <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
          <span className="h-0.5 w-5 rounded bg-primary" /> Herond Point · Funnel &amp; Economy
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Herond Point</h1>
            <p className="mt-2 max-w-[74ch] text-muted-foreground">Browse-to-earn health. Unit = account. Every block names its source: <span className="font-medium text-emerald-600">live</span> telemetry, <span className="font-medium text-primary">point DB</span> (exists in the herond-points Postgres, wire it), or <span className="font-medium text-amber-600">not tracked</span> (needs a new event). Field map: <code>HP_DASHBOARD_DB_SPEC.md</code>.</p>
          </div>
          {data && <Badge variant="secondary" className="gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />as of {data.asOf}</Badge>}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-3">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Lens</span>
            <ToggleGroup type="single" value={lens} onValueChange={(v) => v && setLens(v as Lens)} variant="outline" size="sm">
              <ToggleGroupItem value="growth" className="px-3">Growth</ToggleGroupItem>
              <ToggleGroupItem value="product" className="px-3">Product</ToggleGroupItem>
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

      {/* DATA STATUS LEGEND — what's live, what's ready to wire from the herond-points DB, what's a real gap */}
      <div className="mt-6 rounded-xl border border-dashed bg-muted/30 p-4 text-xs">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className="font-semibold uppercase tracking-wider text-muted-foreground">Data status</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500" /><b>Live</b> · telemetry (BigQuery analytics.events)</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-primary" /><b>point DB</b> · exists in herond-points, wire the pipeline</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-500" /><b>not tracked</b> · needs a new event, not in this DB</span>
        </div>
        <p className="mt-2 leading-relaxed text-muted-foreground">Blocks tagged <span className="font-semibold text-primary">point DB</span> print the exact source table below the value. Most placeholders are now DB-backed (points economy, leaderboard, quests, retention, lucky spin). Only <span className="font-semibold text-amber-600">landing / source-quality</span> stay telemetry-only (Welcome CTA + points.herond.org analytics), and <span className="font-semibold text-amber-600">session end-reason / entry surface</span> have no table in this DB.</p>
      </div>

      {!data || !view ? (
        <div className="mt-8 grid gap-4 lg:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}</div>
      ) : (
        <>
          {/* NORTH-STAR ROW */}
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard grain={grain} title="Active earners" sub={`${isWeek ? "this week" : "this month"} · floor`}
              info={<><p>Distinct logged-in <code>user_id</code> with ≥1 Herond Point event this period. A floor: many HP events carry no user_id.</p><p className="mt-1 text-primary">DB-exact: point.user_activity_qualification (is_active_day), or COUNT(DISTINCT user_id) on point.point_transactions (Earn).</p></>}
              value={fmtNum(view.earners)} delta={view.delta} deltaLabel={view.deltaLabel}
              spark={view.series.map((r) => ({ period: r.period, value: r.active_earners }))} />
            <MetricCard grain={grain} title="New Points Users" sub="7d first-earn · floor"
              info={<><p>Distinct accounts whose first HP-earn event (check-in / browse / quest / lottery) falls in the last 7 days.</p><p className="mt-1 text-primary">DB-exact: point.users.created_at.</p></>}
              value={fmtNum(data.newPointsUsers.new_points_users_7d)} hint={`${fmtNum(data.newPointsUsers.prev_7d)} in the prior 7d`} />
            <NotTracked title="Landing → Activated" need="web analytics on points.herond.org (/welcome → activated); not in the point DB" />
            <BackendStat label="Earner retention D30" hint="D30 return-and-earn; unblocked by the DB stable user_id"
              src="point.users.created_at cohort × point.point_transactions / user_activity_qualification activity" />
          </div>

          {lens === "growth" ? (
            <>
              {/* FUNNEL — 3 landing entry paths → check-in → earn */}
              <Section title="The funnel" aside={<span className="text-sm text-muted-foreground">3 landing paths → check-in → earn</span>}>
                <Card className="p-5">
                  <FunnelStep name="Landing" side="points.herond.org" frac={1} tracked={false} />
                  <div className="my-3 grid gap-3 rounded-xl border border-dashed border-amber-400/40 bg-amber-500/[0.03] p-3.5 sm:grid-cols-3">
                    <ForkCol tone="warn" title="Non-Herond browser" desc="sees Download button → goes to the download page" chip="install not attributable" />
                    <ForkCol tone="blue" title="Herond · logged-out" desc="sees Earn point → account login → redirects back to HP" />
                    <ForkCol tone="good" title="Herond · logged-in" desc="straight into the Herond Point check-in UI" />
                  </div>
                  <FunnelStep name="Reached HP UI (check-in)" side="start_hp_session" count={data.kpi.session_starts} frac={0.42} conv="partial" tracked={true} />
                  <FunnelStep name="First HP earned" side="points_earn_events" count={view.earners} frac={0.33} tracked={true} />
                  <FunnelStep name="Retained" side="returned & earned" frac={0.12} tracked={false} />
                  <p className="mt-2 text-xs text-muted-foreground">Landing splits by browser and login state (3 paths above). <strong>Reached HP UI</strong> (<code>start_hp_session</code>) is telemetry only, this DB has no session table. <strong>First HP earned</strong> and <strong>Retained</strong> are DB-exact: <span className="font-mono text-[11px] text-primary">point.point_transactions</span> (first Earn per user, then repeat activity). Landing / download / login steps still need points.herond.org web-analytics + install attribution.</p>
                </Card>
              </Section>

              {/* SOURCE QUALITY + RETENTION (both placeholder) */}
              <Section title="Source quality &amp; retention">
                <div className="grid gap-4 lg:grid-cols-2">
                  <NotTracked title="Source quality (Ads / X / Referral)" need="utm_source at landing + landing_session→account stitch (Welcome CTA); not in the point DB" big />
                  <BackendStat label="Retention summary (D1 / D7 / D30)" hint="earner cohorts by first-seen; now buildable on the stable user_id"
                    src="point.users.created_at cohort × point.point_transactions activity" big />
                </div>
              </Section>
            </>
          ) : (
            <>
              {/* ECONOMY — mirrors prototype; HP-ledger figures come from Herond backend → BigQuery */}
              <Section title="Points economy" aside={<span className="text-sm text-muted-foreground">HP ledger · from Herond backend → BigQuery</span>}>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <BackendStat label="Users with points" hint="accounts holding ≥1 HP · snapshot" tag="snapshot"
                    src="point.point_balances · COUNT(user_id) WHERE current_balance > 0" />
                  <BackendStat label="HP distributed" hint="granted in the period"
                    src="point.point_transactions · SUM(points_change) WHERE transaction_type = 'Earn'" />
                  <BackendStat label="HP burnt" hint="spent / redeemed in the period"
                    src="point.point_transactions · SUM(ABS(points_change)) 'Burn' · or reward_redemptions.points_deducted" />
                  <Card className="gap-0 p-4">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Active earners</span>
                    <span className="mt-1.5 block text-2xl font-bold tabular-nums">{fmtNum(view.earners)}</span>
                    <span className="mt-1 block text-[11px] text-muted-foreground">≥1 HP earned this period · same as North Star</span>
                  </Card>
                </div>
                <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-dashed border-primary/30 bg-primary/[0.06] px-3 py-1.5 font-mono text-[11px] font-semibold text-primary">
                  <span className="leading-none">⛓</span>reconciliation · point.point_balances: total_earned − total_burned = current_balance
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Exact HP amounts (distributed / burnt / balances / circulating supply / leaderboard) come from the <strong className="text-foreground">herond-points Postgres ledger</strong> (<code>point.point_transactions</code> + <code>point.point_balances</code>), exported to parquet like the other sources. Field map in <code>HP_DASHBOARD_DB_SPEC.md</code>.</p>
              </Section>

              {/* LEADERBOARD — placeholder mirroring prototype (backend ledger) */}
              <Section title="Leaderboard" aside={<span className="text-sm text-muted-foreground">top accounts by HP balance · internal-only</span>}>
                <LeaderboardPlaceholder />
              </Section>

              {/* QUESTS — real funnel/dest + portal-state placeholders like prototype */}
              <Section title="Quests" aside={<span className="text-sm text-muted-foreground">quest_completion / claim events</span>}>
                <div className="mb-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <BackendStat label="Active quests" hint="live now · + scheduled / ended"
                    src="point.missions · WHERE status = 'Active' (start_time / end_time window)" />
                  <BackendStat label="Avg quests / user" hint="completions ÷ active earners · rate"
                    src="point.user_mission_progress (rewarded) ÷ active earners" />
                </div>
                <div className="grid gap-4 lg:grid-cols-2">
                  <Card className="gap-0 p-5">
                    <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Quest funnel</div>
                    <div className="mt-0.5 text-xs text-muted-foreground/80">card click → complete → claim. Card-click is telemetry; complete / claim are DB-exact in <span className="font-mono text-primary">point.user_mission_progress</span> (status).</div>
                    <ChartContainer config={{ events: { label: "Events", color: "#6633ff" } }} className="mt-2 h-[210px] w-full">
                      <BarChart data={data.questFunnel} layout="vertical" margin={{ left: 8, right: 24 }}>
                        <XAxis type="number" tickFormatter={fmtCompact} tickLine={false} axisLine={false} className="text-xs" />
                        <YAxis type="category" dataKey="step" width={110} tickLine={false} axisLine={false} className="text-xs" />
                        <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                        <Bar dataKey="events" fill="var(--color-events)" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ChartContainer>
                  </Card>
                  <BarList title="Quest → where it sends users" unit="clicks" labelMap={QUEST_DEST_LABEL}
                    info="Where a quest-card click routes the user. Wallet is #1 → HP feeds the Web3 funnel." data={data.questDest} />
                </div>
              </Section>

              {/* EARNING-ACTION ENGAGEMENT (real, floor) */}
              <Section title="Earning-action engagement" aside={<span className="text-sm text-muted-foreground">participants &amp; events · floor (user_id missing)</span>}>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    { label: "Check-in", ev: "complete_daily_checkin", color: "#3373f6" },
                    { label: "Quests", ev: "claim_quest", color: "#6633ff" },
                    { label: "Browse-to-earn", ev: "complete_browse_cycle", color: "#16c784" },
                    { label: "Referral", ev: "claim_ref_code", color: "#f59e0b" },
                  ].map((a) => {
                    const e = view.ev(a.ev);
                    return <EngageTile key={a.ev} label={a.label} color={a.color} earners={view.earners}
                      participants={e?.identified_users} events={e?.events}
                      evPerP={e && e.identified_users ? e.events / e.identified_users : 0} />;
                  })}
                  <EngageTile label="Lucky spin" color="#8b95a8" earners={view.earners} upcoming
                    src="point.spin_histories · COUNT + SUM(points_won), COUNT(DISTINCT user_id)" />
                </div>
                <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">Counts are telemetry (floor, user_id sparse). DB-exact per action: check-in ← <span className="font-mono text-primary">point.user_daily_check_ins</span> · quests ← <span className="font-mono text-primary">user_mission_progress</span> · browse ← <span className="font-mono text-primary">user_daily_browsings</span> · referral ← <span className="font-mono text-primary">referral_relationships</span>.</p>
              </Section>

              {/* SPECIAL-QUEST CADENCE (real) + ENTRY/END */}
              <Section title="Cadence &amp; sessions">
                <div className="grid gap-4 lg:grid-cols-2">
                  <Card className="gap-0 p-5">
                    <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Check-in streak decay (day in cycle)</div>
                    <div className="mt-0.5 text-xs text-muted-foreground/80">most earners never build a streak (D1 {fmtNum(view.d1)} → D7 {fmtNum(view.d7)}). DB-exact: <span className="font-mono text-primary">point.user_daily_check_ins.streak_day</span></div>
                    <ChartContainer config={{ checkins: { label: "Check-ins", color: "#3373f6" } }} className="mt-2 h-[190px] w-full">
                      <BarChart data={data.streak} margin={{ left: 4, right: 8, top: 8 }}>
                        <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis dataKey="day_in_cycle" tickFormatter={(d) => `D${d}`} tickLine={false} axisLine={false} className="text-xs" />
                        <YAxis tickFormatter={fmtCompact} tickLine={false} axisLine={false} width={36} className="text-xs" />
                        <ChartTooltip content={<ChartTooltipContent labelFormatter={(v) => `Day ${v} of cycle`} />} />
                        <Bar dataKey="checkins" fill="var(--color-checkins)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ChartContainer>
                  </Card>
                  <BarList title="Session end reason" unit="sessions" labelMap={SESSION_END_LABEL}
                    info="≈90% end on a tab-switch away → earning is incidental to browsing. Telemetry only, this DB has no session table." data={data.endReason} />
                </div>
                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                  {(() => {
                    const top = data.entry[0];
                    const tot = data.entry.reduce((s, e) => s + e.value, 0) || 1;
                    return (
                      <Card className="gap-0 p-5">
                        <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Session entry surface</div>
                        <div className="mt-0.5 text-xs text-muted-foreground/80">where HP sessions start</div>
                        <div className="mt-3 flex items-baseline gap-2">
                          <span className="text-xl font-bold tracking-tight">New-tab badge / sidebar</span>
                          <span className="text-sm font-semibold text-primary tabular-nums">{Math.round(((top?.value ?? 0) / tot) * 100)}%</span>
                        </div>
                        <div className="mt-1.5 text-[11px] text-muted-foreground">{fmtNum(tot)} sessions · a single entry point today, no other surface opens HP · telemetry only (no session table in point DB)</div>
                      </Card>
                    );
                  })()}
                </div>
              </Section>

              {/* COHORT RETENTION (placeholder) */}
              <Section title="Cohort retention">
                <BackendStat label="New vs returning · D1 / D7 / D30" hint="account cohorts by first-seen; unblocked by the DB stable user_id"
                  src="point.users.created_at cohort × point.point_transactions / user_activity_qualification activity" big />
              </Section>
            </>
          )}

          {/* EARN MIX (shared, real) */}
          <Section title="Earn mix over time" aside={<span className="text-sm text-muted-foreground">successful earn actions per day, by type</span>}>
            <Card className="p-5">
              <ChartContainer
                config={Object.fromEntries(view.actions.map((a, i) => [a, { label: ACTION_LABEL[a] ?? a, color: PIE[i % PIE.length] }]))}
                className="h-[220px] w-full">
                <LineChart data={view.mix} margin={{ left: 4, right: 8, top: 8 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="period" tickFormatter={(v) => String(v).slice(5)} tickLine={false} axisLine={false} className="text-xs" minTickGap={24} />
                  <YAxis tickFormatter={fmtCompact} tickLine={false} axisLine={false} width={38} className="text-xs" />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  {view.actions.map((a, i) => <Line key={a} type="monotone" dataKey={a} stroke={PIE[i % PIE.length]} strokeWidth={2} dot={false} />)}
                </LineChart>
              </ChartContainer>
              <p className="mt-2 text-[11px] text-muted-foreground">Telemetry (successful earn events per day). DB-exact: <span className="font-mono text-primary">point.point_transactions</span> grouped by <span className="font-mono text-primary">source_type</span> per day (24 sources).</p>
            </Card>
          </Section>
        </>
      )}
    </main>
  );
}
