"use client";

import { useEffect, useState } from "react";
import { query } from "./duckdb";

// Herond Point (browse-to-earn rewards). All series come from custom telemetry
// (herond_us). "Earners" are distinct logged-in user_id carrying an HP event — a
// FLOOR, since user_id is missing on many HP events (see hp tickets / HP_DATA_ISSUES).

export type HpKpi = {
  active_earners: number; session_starts: number; median_session_sec: number;
  daily_checkins: number; browse_cycles: number; quest_claims: number; quest_claim_rate: number;
  lottery_tickets: number; referral_ok: number; referral_attempts: number; earn_actions: number;
};
export type EarnerPoint = { period: string; active_earners: number; hp_events: number; session_starts: number };
export type WeeklyEarner = EarnerPoint;
export type DailyPoint = { period: string; active_earners: number; session_starts: number; hp_events: number };
export type ActionDaily = { period: string; action: string; events: number };
export type Streak = { day_in_cycle: number; checkins: number; users: number };
export type FunnelStep = { step_order: number; step: string; events: number };
export type NamedCount = { name: string; value: number };
export type PlatformRow = { platform: string; earners: number; hp_events: number };
export type EventRow = { event_name: string; events: number; identified_users: number };

export type NewPointsUsers = { new_points_users_7d: number; prev_7d: number };

export type HerondPoint = {
  kpi: HpKpi;
  newPointsUsers: NewPointsUsers;
  asOf: string;
  weekly: EarnerPoint[];
  monthly: EarnerPoint[];
  daily: DailyPoint[];
  actions: ActionDaily[];
  streak: Streak[];
  questFunnel: FunnelStep[];
  questDest: NamedCount[];
  entry: NamedCount[];
  endReason: NamedCount[];
  platform: PlatformRow[];
  events: EventRow[];
};

const SQL = {
  kpi: `SELECT * FROM herond_us.hp_kpi`,
  newPointsUsers: `SELECT new_points_users_7d, prev_7d FROM herond_us.hp_new_points_users`,
  asOf: `SELECT strftime(MAX(date), '%Y-%m-%d') AS data_as_of FROM herond_us.hp_sessions_daily`,
  weekly: `SELECT strftime(week_start, '%Y-%m-%d') AS period, active_earners, hp_events, session_starts
           FROM herond_us.hp_weekly_earners ORDER BY week_start`,
  monthly: `SELECT strftime(month_start, '%Y-%m') AS period, active_earners, hp_events, session_starts
            FROM herond_us.hp_monthly_earners ORDER BY month_start`,
  daily: `SELECT strftime(date, '%Y-%m-%d') AS period, active_earners, session_starts, hp_events
          FROM herond_us.hp_sessions_daily ORDER BY date`,
  actions: `SELECT strftime(date, '%Y-%m-%d') AS period, action, events
            FROM herond_us.hp_actions_daily ORDER BY date, action`,
  streak: `SELECT day_in_cycle, checkins, users FROM herond_us.hp_checkin_streak ORDER BY day_in_cycle`,
  questFunnel: `SELECT step_order, step, events FROM herond_us.hp_quest_funnel ORDER BY step_order`,
  questDest: `SELECT destination AS name, clicks AS value FROM herond_us.hp_quest_destination ORDER BY clicks DESC`,
  entry: `SELECT entry AS name, sessions AS value FROM herond_us.hp_entry_source ORDER BY sessions DESC`,
  endReason: `SELECT end_reason AS name, sessions AS value FROM herond_us.hp_session_end_reason ORDER BY sessions DESC`,
  platform: `SELECT platform, earners, hp_events FROM herond_us.hp_platform_mix ORDER BY hp_events DESC`,
  events: `SELECT event_name, events, identified_users FROM herond_us.hp_event_volume ORDER BY events DESC LIMIT 12`,
};

export async function loadHerondPoint(): Promise<HerondPoint> {
  const [kpi, newPointsUsers, asOf, weekly, monthly, daily, actions, streak, questFunnel, questDest, entry, endReason, platform, events] =
    await Promise.all([
      query<HpKpi>(SQL.kpi),
      query<NewPointsUsers>(SQL.newPointsUsers),
      query<{ data_as_of: string }>(SQL.asOf),
      query<EarnerPoint>(SQL.weekly),
      query<EarnerPoint>(SQL.monthly),
      query<DailyPoint>(SQL.daily),
      query<ActionDaily>(SQL.actions),
      query<Streak>(SQL.streak),
      query<FunnelStep>(SQL.questFunnel),
      query<NamedCount>(SQL.questDest),
      query<NamedCount>(SQL.entry),
      query<NamedCount>(SQL.endReason),
      query<PlatformRow>(SQL.platform),
      query<EventRow>(SQL.events),
    ]);
  return {
    kpi: kpi[0], newPointsUsers: newPointsUsers[0] ?? { new_points_users_7d: 0, prev_7d: 0 },
    asOf: asOf[0]?.data_as_of ?? "",
    weekly, monthly, daily, actions, streak, questFunnel, questDest, entry, endReason, platform, events,
  };
}

export function useHerondPoint() {
  const [data, setData] = useState<HerondPoint | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    loadHerondPoint().then(setData).catch((e) => setError(String(e?.message ?? e)));
  }, []);
  return { data, error };
}

// Pivot hp_actions_daily [{period, action, events}] → [{period, <action>: n, ...}] for a stacked/line chart.
export function pivotActions(rows: ActionDaily[]): { data: Record<string, number | string>[]; actions: string[] } {
  const actions = Array.from(new Set(rows.map((r) => r.action)));
  const byPeriod = new Map<string, Record<string, number | string>>();
  for (const r of rows) {
    const e = byPeriod.get(r.period) ?? { period: r.period };
    e[r.action] = r.events;
    byPeriod.set(r.period, e);
  }
  return { data: Array.from(byPeriod.values()), actions };
}
