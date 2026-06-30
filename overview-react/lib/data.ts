"use client";

import { query } from "./duckdb";

export type Pulse = {
  total_wau: number; wau_wow: number; total_dau: number; stickiness: number;
  total_whu: number; whu_wow: number; mobile_wau: number; desktop_wau: number;
  mobile_wow: number; desktop_wow: number; mobile_mau: number; desktop_mau: number;
  mobile_mau_mom: number; data_as_of: string;
};
export type WalletKpi = { wallet_mau: number; new_wallets: number };
export type RetOs = { platform: string; d1r: number; d7r: number; d30r: number; cohort: number };
export type WauFlowPoint = { period: string; retained: number; churned: number; resurrected: number; new_active: number };
export type Market = { country: string; wau: number; wow: number };
export type EngagedPoint = { period: string; engaged_minutes: number };
export type DownloadRow = { period: string; Android: number; iOS: number; Desktop: number };
// Top-market MAU for the last complete month + the two prior months, so the page
// can compare against the adjacent month (dirty) or the prior clean month (clean).
export type MonthlyMarket = { country: string; mau: number; mau_prev: number; mau_base: number };
export type SeriesRow = { period: string; platform: string; active_users: number };
export type MhuPoint = { period: string; mhu: number };
export type WhuPoint = { period: string; whu: number };
export type NewUsersOsRow = { period: string; Windows: number; macOS: number; Android: number; iOS: number };
export type DauOs = { Windows: number; macOS: number; Android: number; iOS: number };
export type Totals = { swap_volume: number; wallets: number; markets: number };
export type Crash = {
  android_cf: number; android_crashed: number; android_active: number; android_events: number;
  ios_cf: number; ios_crashed: number; ios_active: number; ios_events: number;
};
export type CrashVersion = { platform: string; app_version: string; cf: number; au: number; cu: number; ce: number };
export type WalletNewPoint = { period: string; new_wallets: number };
export type WalletSwapPoint = { period: string; success_rate: number; initiated: number };
export type WalletBackupPoint = { period: string; backup_pct: number; created: number; backed_up: number };
export type WalletMauPoint = { period: string; mau: number };
export type WalletMtuPoint = { period: string; active_wallets: number };
export type WalletSigningPoint = { period: string; signing_monthly: number; signing_cumul: number };
export type WalletRetentionPoint = { period: string; creators: number; retained_7d: number; retention_pct: number };
export type WalletTypeRow = { wallet_tag_label: string; signing_events: number };
export type WalletPlatformRow = { platform_label: string; surface: string; users: number };

export type Overview = {
  pulse: Pulse;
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
  walletMauMonthly: WalletMauPoint[];
  walletMtu: WalletMtuPoint[];
  walletSigning: WalletSigningPoint[];
  walletRetention7d: WalletRetentionPoint[];
  walletTypeMix: WalletTypeRow[];
  walletPlatform: WalletPlatformRow[];
  retOs: RetOs[];
  wauFlowWeekly: WauFlowPoint[];
  markets: Market[];
  engaged: EngagedPoint[];
  engagedMonthly: EngagedPoint[];
  mhuMonthly: MhuPoint[];
  whuWeekly: WhuPoint[];
  marketsMonthly: MonthlyMarket[];
  newUsersOsWeekly: NewUsersOsRow[];
  newUsersOsMonthly: NewUsersOsRow[];
  downloads: DownloadRow[];
  dauOs: DauOs;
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
    SELECT platform, app_version, crash_free_users_rate AS cf, active_users AS au, crashed_users AS cu, crash_events AS ce
    FROM herond_apac.mobile_crash_by_version
    WHERE active_users >= 5000
    ORDER BY crash_free_users_rate ASC
    LIMIT 1`,
  crashVersions: `
    SELECT platform, app_version, crash_free_users_rate AS cf, active_users AS au, crashed_users AS cu, crash_events AS ce
    FROM herond_apac.mobile_crash_by_version
    WHERE active_users >= 200
    ORDER BY active_users DESC
    LIMIT 20`,
  walletNew: `SELECT strftime(month_start, '%Y-%m') AS period, new_wallets FROM herond_us.wallet_new_monthly ORDER BY month_start`,
  walletSwap: `SELECT strftime(month_start, '%Y-%m') AS period, success_rate, initiated FROM herond_us.wallet_swap_rate_monthly ORDER BY month_start`,
  walletBackup: `SELECT strftime(month_start, '%Y-%m') AS period, backup_pct, created, backed_up FROM herond_us.wallet_backup_monthly ORDER BY month_start`,
  walletMauMonthly: `SELECT strftime(month_start, '%Y-%m') AS period, mau FROM herond_us.wallet_active_users_monthly ORDER BY month_start`,
  walletMtu: `SELECT strftime(month, '%Y-%m') AS period, active_wallets FROM herond_us.wallet_active_signing_users_monthly ORDER BY month`,
  walletSigning: `SELECT strftime(month_start, '%Y-%m') AS period, signing_monthly, signing_cumul FROM herond_us.wallet_signing_monthly ORDER BY month_start`,
  walletRetention7d: `SELECT strftime(cohort_month, '%Y-%m') AS period, creators, retained_7d, retention_pct FROM herond_us.wallet_retention_7d ORDER BY cohort_month`,
  walletTypeMix: `SELECT wallet_tag_label, signing_events FROM herond_us.wallet_type_mix ORDER BY signing_events DESC`,
  walletPlatform: `SELECT platform_label, surface, users FROM herond_us.wallet_platform_users ORDER BY users DESC`,
  walletKpi: `
    SELECT
      (SELECT mau FROM herond_us.wallet_active_users_monthly ORDER BY month_start DESC LIMIT 1) AS wallet_mau,
      (SELECT new_wallets FROM herond_us.wallet_new_monthly ORDER BY month_start DESC LIMIT 1) AS new_wallets`,
  wauFlowWeekly: `
    SELECT period, SUM(retained) AS retained, SUM(churned) AS churned, SUM(resurrected) AS resurrected, SUM(new_active) AS new_active FROM (
      SELECT strftime(week_start, '%Y-%m-%d') AS period, retained, churned, resurrected, new_active FROM herond_us.overview_wau_flow_weekly WHERE week_start >= DATE '2026-04-20'
      UNION ALL
      SELECT strftime(week_start, '%Y-%m-%d') AS period, retained, churned, resurrected, new_active FROM herond_apac.overview_wau_flow_weekly WHERE week_start >= DATE '2026-04-20'
    ) GROUP BY period ORDER BY period`,
  markets: `SELECT country, wau, wow FROM herond_apac.overview_market_quality ORDER BY wau DESC`,
  downloads: `
    SELECT period, SUM(android) AS "Android", SUM(ios) AS "iOS", SUM(desktop) AS "Desktop" FROM (
      SELECT strftime(month, '%Y-%m') AS period, android_downloads AS android, ios_downloads AS ios, 0 AS desktop
      FROM herond_apac.mobile_downloads_monthly
      UNION ALL
      SELECT strftime(month, '%Y-%m') AS period, 0, 0, downloads
      FROM herond_us.desktop_downloads_monthly
    ) GROUP BY period ORDER BY period`,
  // Mobile-only: desktop engagement_time_msec is a cumulative/wall-clock value
  // (not a GA4-style incremental delta) and over-counts ~100x, so it is excluded
  // until the client field is fixed. See tickets/ENGAGEMENT_TIME_MSEC_FIX.md.
  engaged: `SELECT strftime(week_start, '%Y-%m-%d') AS period, engaged_minutes FROM herond_apac.overview_engaged_attention ORDER BY week_start`,
  engagedMonthly: `SELECT strftime(month, '%Y-%m') AS period, engaged_minutes FROM herond_apac.overview_engaged_attention_monthly ORDER BY month`,
  // Monthly Habitual Users series (us + apac), last ~12 complete months incl. April.
  mhuMonthly: `
    SELECT period, SUM(mhu) AS mhu FROM (
      SELECT strftime(month, '%Y-%m') AS period, mhu FROM herond_us.overview_mhu
      UNION ALL
      SELECT strftime(month, '%Y-%m') AS period, mhu FROM herond_apac.overview_mhu
    ) GROUP BY period ORDER BY period`,
  // Weekly Habitual Users series (us + apac); pre-spike weeks dropped to match the
  // active-weekly window (data starts 2026-04-20).
  whuWeekly: `
    SELECT period, SUM(whu) AS whu FROM (
      SELECT strftime(week_start, '%Y-%m-%d') AS period, whu FROM herond_us.overview_whu_weekly WHERE week_start >= DATE '2026-04-20'
      UNION ALL
      SELECT strftime(week_start, '%Y-%m-%d') AS period, whu FROM herond_apac.overview_whu_weekly WHERE week_start >= DATE '2026-04-20'
    ) GROUP BY period ORDER BY period`,
  marketsMonthly: `SELECT country, mau, mau_prev, mau_base FROM herond_apac.overview_market_quality_monthly ORDER BY mau DESC`,
  // Average daily active users per OS over the last 7 complete days — numerator for
  // per-platform stickiness (paired client-side with each OS's latest-week WAU).
  dauOs: `
    WITH dm AS (SELECT MAX(date) AS d FROM herond_us.desktop_daily_metrics),
         mm AS (SELECT MAX(date) AS d FROM herond_apac.mobile_daily_metrics)
    SELECT
      (SELECT AVG(dau_windows) FROM herond_us.desktop_daily_metrics, dm WHERE date > dm.d - INTERVAL 7 DAY) AS "Windows",
      (SELECT AVG(dau_macos)   FROM herond_us.desktop_daily_metrics, dm WHERE date > dm.d - INTERVAL 7 DAY) AS "macOS",
      (SELECT AVG(dau_android) FROM herond_apac.mobile_daily_metrics, mm WHERE date > mm.d - INTERVAL 7 DAY) AS "Android",
      (SELECT AVG(dau_ios)     FROM herond_apac.mobile_daily_metrics, mm WHERE date > mm.d - INTERVAL 7 DAY) AS "iOS"`,
  // New users per OS, weekly series (desktop + mobile daily metrics). Pre-spike
  // weeks dropped and the current partial week excluded.
  newUsersOsWeekly: `
    WITH dd AS (
      SELECT date, new_users_windows AS w, new_users_macos AS m, 0 AS a, 0 AS i FROM herond_us.desktop_daily_metrics
      UNION ALL
      SELECT date, 0, 0, new_users_android, new_users_ios FROM herond_apac.mobile_daily_metrics
    )
    SELECT strftime(date_trunc('week', date), '%Y-%m-%d') AS period,
      SUM(w) AS "Windows", SUM(m) AS "macOS", SUM(a) AS "Android", SUM(i) AS "iOS"
    FROM dd
    WHERE date >= DATE '2026-04-20' AND date < date_trunc('week', current_date)
    GROUP BY 1 ORDER BY 1`,
  // New users per OS, monthly series; the current partial month excluded, April kept.
  newUsersOsMonthly: `
    WITH dd AS (
      SELECT date, new_users_windows AS w, new_users_macos AS m, 0 AS a, 0 AS i FROM herond_us.desktop_daily_metrics
      UNION ALL
      SELECT date, 0, 0, new_users_android, new_users_ios FROM herond_apac.mobile_daily_metrics
    )
    SELECT strftime(date_trunc('month', date), '%Y-%m') AS period,
      SUM(w) AS "Windows", SUM(m) AS "macOS", SUM(a) AS "Android", SUM(i) AS "iOS"
    FROM dd
    WHERE date < date_trunc('month', current_date)
    GROUP BY 1 ORDER BY 1`,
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
  const [pulse, weekly, monthly, geo, funnel, chain, retention, totals, crash, crashVersion, crashVersions, walletKpi, retOs, wauFlowWeekly, markets, engaged, engagedMonthly, mhuMonthly, whuWeekly, marketsMonthly, newUsersOsWeekly, newUsersOsMonthly, downloads, walletNew, walletSwap, walletBackup, dauOs, walletMauMonthly, walletMtu, walletSigning, walletRetention7d, walletTypeMix, walletPlatform] =
    await Promise.all([
      query<Pulse>(SQL.pulse),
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
      query<WauFlowPoint>(SQL.wauFlowWeekly),
      query<Market>(SQL.markets),
      query<EngagedPoint>(SQL.engaged),
      query<EngagedPoint>(SQL.engagedMonthly),
      query<MhuPoint>(SQL.mhuMonthly),
      query<WhuPoint>(SQL.whuWeekly),
      query<MonthlyMarket>(SQL.marketsMonthly),
      query<NewUsersOsRow>(SQL.newUsersOsWeekly),
      query<NewUsersOsRow>(SQL.newUsersOsMonthly),
      query<DownloadRow>(SQL.downloads),
      query<WalletNewPoint>(SQL.walletNew),
      query<WalletSwapPoint>(SQL.walletSwap),
      query<WalletBackupPoint>(SQL.walletBackup),
      query<DauOs>(SQL.dauOs),
      query<WalletMauPoint>(SQL.walletMauMonthly),
      query<WalletMtuPoint>(SQL.walletMtu),
      query<WalletSigningPoint>(SQL.walletSigning),
      query<WalletRetentionPoint>(SQL.walletRetention7d),
      query<WalletTypeRow>(SQL.walletTypeMix),
      query<WalletPlatformRow>(SQL.walletPlatform),
    ]);
  return {
    pulse: pulse[0], weekly, monthly, geo, funnel, chain,
    retention, totals: totals[0], crash: crash[0], crashVersion: crashVersion[0] ?? null,
    crashVersions, walletKpi: walletKpi[0], retOs,
    wauFlowWeekly, markets, engaged, downloads,
    engagedMonthly, mhuMonthly, whuWeekly, marketsMonthly, newUsersOsWeekly, newUsersOsMonthly,
    walletNew, walletSwap, walletBackup, walletMauMonthly, walletMtu, walletSigning, walletRetention7d, walletTypeMix, walletPlatform,
    dauOs: dauOs[0] ?? { Windows: 0, macOS: 0, Android: 0, iOS: 0 },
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
