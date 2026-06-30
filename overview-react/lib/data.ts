"use client";

import { query } from "./duckdb";

export type Pulse = {
  total_wau: number; wau_wow: number; total_dau: number; stickiness: number;
  total_whu: number; whu_wow: number; mobile_wau: number; desktop_wau: number;
  mobile_wow: number; desktop_wow: number; mobile_mau: number; desktop_mau: number;
  mobile_mau_mom: number; data_as_of: string;
};
export type NewUsers = { new_cur: number; new_prev: number; new_wow: number };
export type WalletKpi = { wallet_mau: number; new_wallets: number };
export type RetOs = { platform: string; d1r: number; d7r: number; d30r: number; cohort: number };
export type WauFlow = { retained: number; churned: number; resurrected: number; new_active: number; wau: number; wau_prev: number };
export type Market = { country: string; wau: number; wow: number };
export type EngagedPoint = { period: string; engaged_minutes: number };
export type DownloadRow = { period: string; Android: number; iOS: number; Desktop: number };
export type MonthlyMarket = { country: string; mau: number; mom: number };
export type SeriesRow = { period: string; platform: string; active_users: number };
export type Totals = { swap_volume: number; wallets: number; markets: number };
export type Crash = {
  android_cf: number; android_crashed: number; android_active: number; android_events: number;
  ios_cf: number; ios_crashed: number; ios_active: number; ios_events: number;
};
export type CrashVersion = { app_version: string; cf: number; au: number; cu: number; ce: number };
export type WalletNewPoint = { period: string; new_wallets: number };
export type WalletSwapPoint = { period: string; success_rate: number; initiated: number };
export type WalletBackupPoint = { period: string; backup_pct: number };

export type Overview = {
  pulse: Pulse;
  newUsers: NewUsers;
  weekly: SeriesRow[];
  monthly: SeriesRow[];
  geo: { country: string; users: number; pct_share: number }[];
  funnel: { step_label: string; unique_users: number }[];
  chain: { chain_name: string; volume_usd: number }[];
  retention: { cohort: string; week_1_rate: number }[];
  totals: Totals;
  crash: Crash;
  crashVersion: CrashVersion | null;
  crashVersions: CrashVersion[];
  walletKpi: WalletKpi;
  walletNew: WalletNewPoint[];
  walletSwap: WalletSwapPoint[];
  walletBackup: WalletBackupPoint[];
  retOs: RetOs[];
  wauFlow: WauFlow;
  markets: Market[];
  engaged: EngagedPoint[];
  engagedMonthly: EngagedPoint[];
  mhu: { mhu: number; mhu_base: number };
  marketsMonthly: MonthlyMarket[];
  newUsersMonthly: { new_cur: number; new_base: number };
  downloads: DownloadRow[];
};

const SQL = {
  pulse: `
    WITH d AS (SELECT * FROM herond_us.desktop_scorecards_wow),
         m AS (SELECT * FROM herond_apac.mobile_scorecards_wow),
         wu AS (SELECT * FROM herond_us.overview_whu),
         wm AS (SELECT * FROM herond_apac.overview_whu)
    SELECT
      d.wau + m.wau AS total_wau,
      ((d.wau + m.wau) * 1.0 / NULLIF(d.wau_prev_week + m.wau_prev_week, 0)) - 1 AS wau_wow,
      d.dau + m.dau AS total_dau,
      (d.dau + m.dau) * 1.0 / NULLIF(d.wau + m.wau, 0) AS stickiness,
      wu.whu + wm.whu AS total_whu,
      ((wu.whu + wm.whu) * 1.0 / NULLIF(wu.whu_prev_week + wm.whu_prev_week, 0)) - 1 AS whu_wow,
      m.wau AS mobile_wau, d.wau AS desktop_wau,
      (m.wau * 1.0 / NULLIF(m.wau_prev_week, 0)) - 1 AS mobile_wow,
      (d.wau * 1.0 / NULLIF(d.wau_prev_week, 0)) - 1 AS desktop_wow,
      m.mau AS mobile_mau, d.mau AS desktop_mau,
      (m.mau * 1.0 / NULLIF(m.mau_prev_month, 0)) - 1 AS mobile_mau_mom,
      d.data_as_of AS data_as_of
    FROM d, m, wu, wm`,
  newUsers: `
    WITH dd AS (
      SELECT date, (new_users_windows + new_users_macos) AS n FROM herond_us.desktop_daily_metrics
      UNION ALL
      SELECT date, (new_users_android + new_users_ios) AS n FROM herond_apac.mobile_daily_metrics
    ), mx AS (SELECT MAX(date) AS last_date FROM dd)
    SELECT
      SUM(CASE WHEN date > last_date - INTERVAL 7 DAY THEN n ELSE 0 END) AS new_cur,
      SUM(CASE WHEN date > last_date - INTERVAL 14 DAY AND date <= last_date - INTERVAL 7 DAY THEN n ELSE 0 END) AS new_prev,
      (SUM(CASE WHEN date > last_date - INTERVAL 7 DAY THEN n ELSE 0 END) * 1.0
        / NULLIF(SUM(CASE WHEN date > last_date - INTERVAL 14 DAY AND date <= last_date - INTERVAL 7 DAY THEN n ELSE 0 END), 0)) - 1 AS new_wow
    FROM dd, mx`,
  weekly: `
    SELECT strftime(week_start, '%Y-%m-%d') AS period, os AS platform, active_users
    FROM (
      SELECT week_start, os, active_users FROM herond_us.overview_active_weekly
      UNION ALL
      SELECT week_start, os, active_users FROM herond_apac.overview_active_weekly
    )
    WHERE week_start >= DATE '2026-04-20'
    ORDER BY week_start, os`,
  monthly: `
    SELECT period, platform, active_users FROM (
      SELECT strftime(month, '%Y-%m') AS period, platform, mau AS active_users
      FROM herond_us.desktop_mau_monthly WHERE platform IN ('Windows', 'macOS')
      UNION ALL
      SELECT strftime(month, '%Y-%m') AS period, platform, mau AS active_users
      FROM herond_apac.mobile_mau_monthly
    ) ORDER BY period, platform`,
  geo: `SELECT country, users, pct_share FROM herond_apac.mobile_geo_top ORDER BY users DESC LIMIT 8`,
  funnel: `SELECT step_label, unique_users FROM herond_us.wallet_full_funnel WHERE step_order IN (2,3,5,6,8) ORDER BY step_order`,
  chain: `SELECT chain_name, volume_usd FROM herond_us.wallet_chain_breakdown ORDER BY volume_usd DESC`,
  retention: `SELECT strftime(cohort_week, '%b %d') AS cohort, week_1_rate FROM herond_us.desktop_retention_cohort_weekly WHERE platform = 'Windows' AND week_1_rate IS NOT NULL ORDER BY cohort_week`,
  totals: `
    SELECT
      (SELECT total_volume_usd FROM herond_us.wallet_lifetime_totals) AS swap_volume,
      (SELECT total_wallets FROM herond_us.wallet_lifetime_totals) AS wallets,
      (SELECT COUNT(*) FROM herond_apac.mobile_geo_top) AS markets`,
  crash: `
    SELECT
      MAX(CASE WHEN platform = 'Android' THEN crash_free_users_rate END) AS android_cf,
      MAX(CASE WHEN platform = 'Android' THEN crashed_users END) AS android_crashed,
      MAX(CASE WHEN platform = 'Android' THEN active_users END) AS android_active,
      MAX(CASE WHEN platform = 'Android' THEN crash_events END) AS android_events,
      MAX(CASE WHEN platform = 'iOS' THEN crash_free_users_rate END) AS ios_cf,
      MAX(CASE WHEN platform = 'iOS' THEN crashed_users END) AS ios_crashed,
      MAX(CASE WHEN platform = 'iOS' THEN active_users END) AS ios_active,
      MAX(CASE WHEN platform = 'iOS' THEN crash_events END) AS ios_events
    FROM herond_apac.mobile_crash_free_30d`,
  // Worst-crashing release with a meaningful install base (bad-release radar).
  crashVersion: `
    SELECT app_version, crash_free_users_rate AS cf, active_users AS au, crashed_users AS cu, crash_events AS ce
    FROM herond_apac.mobile_crash_by_version
    WHERE active_users >= 5000
    ORDER BY crash_free_users_rate ASC
    LIMIT 1`,
  crashVersions: `
    SELECT app_version, crash_free_users_rate AS cf, active_users AS au, crashed_users AS cu, crash_events AS ce
    FROM herond_apac.mobile_crash_by_version
    WHERE active_users >= 200
    ORDER BY active_users DESC
    LIMIT 8`,
  walletNew: `SELECT strftime(month_start, '%Y-%m') AS period, new_wallets FROM herond_us.wallet_new_monthly ORDER BY month_start`,
  walletSwap: `SELECT strftime(month_start, '%Y-%m') AS period, success_rate, initiated FROM herond_us.wallet_swap_rate_monthly ORDER BY month_start`,
  walletBackup: `SELECT strftime(month_start, '%Y-%m') AS period, backup_pct FROM herond_us.wallet_backup_monthly ORDER BY month_start`,
  walletKpi: `
    SELECT
      (SELECT mau FROM herond_us.wallet_active_users_monthly ORDER BY month_start DESC LIMIT 1) AS wallet_mau,
      (SELECT new_wallets FROM herond_us.wallet_new_monthly ORDER BY month_start DESC LIMIT 1) AS new_wallets`,
  wauFlow: `
    SELECT
      (SELECT retained FROM herond_us.overview_wau_flow) + (SELECT retained FROM herond_apac.overview_wau_flow) AS retained,
      (SELECT churned FROM herond_us.overview_wau_flow) + (SELECT churned FROM herond_apac.overview_wau_flow) AS churned,
      (SELECT resurrected FROM herond_us.overview_wau_flow) + (SELECT resurrected FROM herond_apac.overview_wau_flow) AS resurrected,
      (SELECT new_active FROM herond_us.overview_wau_flow) + (SELECT new_active FROM herond_apac.overview_wau_flow) AS new_active,
      (SELECT wau FROM herond_us.overview_wau_flow) + (SELECT wau FROM herond_apac.overview_wau_flow) AS wau,
      (SELECT wau_prev FROM herond_us.overview_wau_flow) + (SELECT wau_prev FROM herond_apac.overview_wau_flow) AS wau_prev`,
  markets: `SELECT country, wau, wow FROM herond_apac.overview_market_quality ORDER BY wau DESC`,
  downloads: `
    SELECT period, SUM(android) AS "Android", SUM(ios) AS "iOS", SUM(desktop) AS "Desktop" FROM (
      SELECT strftime(month, '%Y-%m') AS period, android_downloads AS android, ios_downloads AS ios, 0 AS desktop
      FROM herond_apac.mobile_downloads_monthly
      UNION ALL
      SELECT strftime(month, '%Y-%m') AS period, 0, 0, downloads
      FROM herond_us.desktop_downloads_monthly
    ) GROUP BY period ORDER BY period`,
  engaged: `
    SELECT period, SUM(engaged_minutes) AS engaged_minutes FROM (
      SELECT strftime(week_start, '%Y-%m-%d') AS period, engaged_minutes FROM herond_apac.overview_engaged_attention
      UNION ALL
      SELECT strftime(week_start, '%Y-%m-%d') AS period, engaged_minutes FROM herond_us.overview_engaged_attention
    ) GROUP BY period ORDER BY period`,
  engagedMonthly: `
    SELECT period, SUM(engaged_minutes) AS engaged_minutes FROM (
      SELECT strftime(month, '%Y-%m') AS period, engaged_minutes FROM herond_apac.overview_engaged_attention_monthly
      UNION ALL
      SELECT strftime(month, '%Y-%m') AS period, engaged_minutes FROM herond_us.overview_engaged_attention_monthly
    ) GROUP BY period ORDER BY period`,
  mhu: `
    SELECT (SELECT mhu FROM herond_us.overview_mhu) + (SELECT mhu FROM herond_apac.overview_mhu) AS mhu,
           (SELECT mhu_base FROM herond_us.overview_mhu) + (SELECT mhu_base FROM herond_apac.overview_mhu) AS mhu_base`,
  marketsMonthly: `SELECT country, mau, mom FROM herond_apac.overview_market_quality_monthly ORDER BY mau DESC`,
  newUsersMonthly: `
    WITH dd AS (
      SELECT date, (new_users_windows + new_users_macos) AS n FROM herond_us.desktop_daily_metrics
      UNION ALL
      SELECT date, (new_users_android + new_users_ios) AS n FROM herond_apac.mobile_daily_metrics
    )
    SELECT
      SUM(CASE WHEN date >= date_trunc('month', current_date) - INTERVAL 1 MONTH AND date < date_trunc('month', current_date) THEN n ELSE 0 END) AS new_cur,
      SUM(CASE WHEN date >= date_trunc('month', current_date) - INTERVAL 3 MONTH AND date < date_trunc('month', current_date) - INTERVAL 2 MONTH THEN n ELSE 0 END) AS new_base
    FROM dd`,
  // D1/D7/D30 per OS from fully-matured cohorts (30–60 days old). Returns retained
  // sums + cohort so the page can show each OS and an exact size-weighted Total.
  retOs: `
    SELECT platform,
      SUM(d1_retained) AS d1r, SUM(d7_retained) AS d7r, SUM(d30_retained) AS d30r, SUM(cohort_size) AS cohort
    FROM (
      SELECT platform, cohort_size, d1_retained, d7_retained, d30_retained, cohort_age_days FROM herond_apac.mobile_retention_cohort
      UNION ALL
      SELECT platform, cohort_size, d1_retained, d7_retained, d30_retained, cohort_age_days FROM herond_us.desktop_retention_cohort
    )
    WHERE cohort_age_days BETWEEN 30 AND 60
    GROUP BY platform`,
};

export async function loadOverview(): Promise<Overview> {
  const [pulse, newUsers, weekly, monthly, geo, funnel, chain, retention, totals, crash, crashVersion, crashVersions, walletKpi, retOs, wauFlow, markets, engaged, engagedMonthly, mhu, marketsMonthly, newUsersMonthly, downloads, walletNew, walletSwap, walletBackup] =
    await Promise.all([
      query<Pulse>(SQL.pulse),
      query<NewUsers>(SQL.newUsers),
      query<SeriesRow>(SQL.weekly),
      query<SeriesRow>(SQL.monthly),
      query<{ country: string; users: number; pct_share: number }>(SQL.geo),
      query<{ step_label: string; unique_users: number }>(SQL.funnel),
      query<{ chain_name: string; volume_usd: number }>(SQL.chain),
      query<{ cohort: string; week_1_rate: number }>(SQL.retention),
      query<Totals>(SQL.totals),
      query<Crash>(SQL.crash),
      query<CrashVersion>(SQL.crashVersion),
      query<CrashVersion>(SQL.crashVersions),
      query<WalletKpi>(SQL.walletKpi),
      query<RetOs>(SQL.retOs),
      query<WauFlow>(SQL.wauFlow),
      query<Market>(SQL.markets),
      query<EngagedPoint>(SQL.engaged),
      query<EngagedPoint>(SQL.engagedMonthly),
      query<{ mhu: number; mhu_base: number }>(SQL.mhu),
      query<MonthlyMarket>(SQL.marketsMonthly),
      query<{ new_cur: number; new_base: number }>(SQL.newUsersMonthly),
      query<DownloadRow>(SQL.downloads),
      query<WalletNewPoint>(SQL.walletNew),
      query<WalletSwapPoint>(SQL.walletSwap),
      query<WalletBackupPoint>(SQL.walletBackup),
    ]);
  return {
    pulse: pulse[0], newUsers: newUsers[0], weekly, monthly, geo, funnel, chain,
    retention, totals: totals[0], crash: crash[0], crashVersion: crashVersion[0] ?? null,
    crashVersions, walletKpi: walletKpi[0], retOs,
    wauFlow: wauFlow[0], markets, engaged, downloads,
    engagedMonthly, mhu: mhu[0] ?? { mhu: 0, mhu_base: 0 }, marketsMonthly, newUsersMonthly: newUsersMonthly[0] ?? { new_cur: 0, new_base: 0 },
    walletNew, walletSwap, walletBackup,
  };
}

// Pivot long [{period, platform, active_users}] → [{period, <platform>: n, ...}] for Recharts.
export function pivotSeries(rows: SeriesRow[]): { data: Record<string, number | string>[]; platforms: string[] } {
  const platforms = Array.from(new Set(rows.map((r) => r.platform)));
  const byPeriod = new Map<string, Record<string, number | string>>();
  for (const r of rows) {
    const e = byPeriod.get(r.period) ?? { period: r.period };
    e[r.platform] = r.active_users;
    byPeriod.set(r.period, e);
  }
  return { data: Array.from(byPeriod.values()), platforms };
}
