"use client";

import * as duckdb from "@duckdb/duckdb-wasm";

// Tables the Overview page reads. Each is served as a static parquet under
// /public/data/<schema>/<name>/<name>.parquet and registered as a DuckDB view
// <schema>.<name> so the SQL below mirrors the Evidence page's references.
const TABLES: { schema: string; name: string }[] = [
  { schema: "herond_us", name: "desktop_scorecards_wow" },
  { schema: "herond_us", name: "overview_whu" },
  { schema: "herond_us", name: "overview_active_weekly" },
  { schema: "herond_us", name: "desktop_mau_monthly" },
  { schema: "herond_us", name: "desktop_daily_metrics" },
  { schema: "herond_us", name: "wallet_full_funnel" },
  { schema: "herond_us", name: "wallet_chain_breakdown" },
  { schema: "herond_us", name: "desktop_retention_cohort_weekly" },
  { schema: "herond_us", name: "desktop_retention_cohort" },
  { schema: "herond_us", name: "wallet_lifetime_totals" },
  { schema: "herond_us", name: "wallet_active_users_monthly" },
  { schema: "herond_us", name: "wallet_new_monthly" },
  { schema: "herond_us", name: "wallet_swap_rate_monthly" },
  { schema: "herond_us", name: "wallet_backup_monthly" },
  { schema: "herond_us", name: "wallet_active_signing_users_monthly" },
  { schema: "herond_us", name: "wallet_signing_monthly" },
  { schema: "herond_us", name: "wallet_retention_7d" },
  { schema: "herond_us", name: "wallet_type_mix" },
  { schema: "herond_us", name: "wallet_platform_users" },
  { schema: "herond_us", name: "overview_wau_flow" },
  { schema: "herond_us", name: "overview_wau_flow_weekly" },
  { schema: "herond_us", name: "overview_engaged_attention" },
  { schema: "herond_us", name: "overview_engaged_attention_monthly" },
  { schema: "herond_us", name: "overview_mhu" },
  { schema: "herond_us", name: "overview_whu_weekly" },
  { schema: "herond_us", name: "desktop_downloads_monthly" },
  { schema: "herond_us", name: "desktop_downloads_total" },
  { schema: "herond_apac", name: "mobile_scorecards_wow" },
  { schema: "herond_apac", name: "mobile_retention_cohort" },
  { schema: "herond_apac", name: "overview_whu" },
  { schema: "herond_apac", name: "overview_active_weekly" },
  { schema: "herond_apac", name: "mobile_mau_monthly" },
  { schema: "herond_apac", name: "mobile_downloads_monthly" },
  { schema: "herond_apac", name: "mobile_daily_metrics" },
  { schema: "herond_apac", name: "mobile_crash_free_30d" },
  { schema: "herond_apac", name: "mobile_crash_by_version" },
  { schema: "herond_apac", name: "mobile_geo_top" },
  { schema: "herond_apac", name: "overview_wau_flow" },
  { schema: "herond_apac", name: "overview_wau_flow_weekly" },
  { schema: "herond_apac", name: "overview_market_quality" },
  { schema: "herond_apac", name: "overview_market_quality_monthly" },
  { schema: "herond_apac", name: "overview_engaged_attention" },
  { schema: "herond_apac", name: "overview_engaged_attention_monthly" },
  { schema: "herond_apac", name: "overview_mhu" },
  { schema: "herond_apac", name: "overview_whu_weekly" },
  // Herond Point (browse-to-earn rewards) — all custom-telemetry (herond_us).
  { schema: "herond_us", name: "hp_kpi" },
  { schema: "herond_us", name: "hp_weekly_earners" },
  { schema: "herond_us", name: "hp_monthly_earners" },
  { schema: "herond_us", name: "hp_sessions_daily" },
  { schema: "herond_us", name: "hp_actions_daily" },
  { schema: "herond_us", name: "hp_checkin_streak" },
  { schema: "herond_us", name: "hp_quest_funnel" },
  { schema: "herond_us", name: "hp_quest_destination" },
  { schema: "herond_us", name: "hp_entry_source" },
  { schema: "herond_us", name: "hp_session_end_reason" },
  { schema: "herond_us", name: "hp_platform_mix" },
  { schema: "herond_us", name: "hp_event_volume" },
  { schema: "herond_us", name: "hp_new_points_users" },
  // Web3 Audience (domain_view, non-Herond) — Snapshot page.
  { schema: "herond_us", name: "web3_audience" },
  { schema: "herond_us", name: "web3_audience_category" },
  { schema: "herond_us", name: "web3_metrics" },
  { schema: "herond_us", name: "web3_audience_daily" },
  // Web3 North Star (/north-star) — NSM union, funnel, QWA, growth accounting.
  { schema: "herond_us", name: "web3_ns_headline" },
  { schema: "herond_us", name: "web3_ns_weekly" },
  { schema: "herond_us", name: "web3_ns_funnel" },
  { schema: "herond_us", name: "web3_ns_qwa" },
  { schema: "herond_us", name: "web3_ns_flow" },
  { schema: "herond_us", name: "web3_ns_top_domains" },
  { schema: "herond_us", name: "web3_ns_platform" },
  { schema: "herond_us", name: "web3_ns_desktop_geo" },
  { schema: "herond_us", name: "web3_ns_category" },
];

let ready: Promise<duckdb.AsyncDuckDB> | null = null;

// ---- global query-loading signal (drives the loading overlay) ----
let pending = 0;
let everStarted = false;
let settledOnce = false;
const loadListeners = new Set<() => void>();
function emitLoad() { for (const l of loadListeners) l(); }
export function subscribeLoading(listener: () => void): () => void {
  loadListeners.add(listener);
  return () => { loadListeners.delete(listener); };
}
// True while a batch of queries is in flight — including the one-time WASM
// download + init that the very first query awaits. Stays false on routes that
// never query (so the overlay never sticks there).
export function isLoading(): boolean {
  return everStarted && (pending > 0 || !settledOnce);
}

async function init(): Promise<duckdb.AsyncDuckDB> {
  const bundles = duckdb.getJsDelivrBundles();
  const bundle = await duckdb.selectBundle(bundles);
  const workerUrl = URL.createObjectURL(
    new Blob([`importScripts("${bundle.mainWorker}");`], { type: "text/javascript" }),
  );
  const worker = new Worker(workerUrl);
  const db = new duckdb.AsyncDuckDB(new duckdb.ConsoleLogger(duckdb.LogLevel.ERROR), worker);
  await db.instantiate(bundle.mainModule, bundle.pthreadWorker ?? undefined);
  URL.revokeObjectURL(workerUrl);

  const origin = window.location.origin;
  // The whole dataset is <1MB. Prefetch every parquet in parallel and register it as
  // an in-memory buffer, so queries never block on per-file HTTP round-trips (and page
  // navigation reuses the buffers). Fall back to lazy URL registration per file so one
  // missing file can't fail the whole init.
  await Promise.all(
    TABLES.map(async (t) => {
      const reg = `${t.schema}__${t.name}.parquet`;
      const url = `${origin}/data/${t.schema}/${t.name}/${t.name}.parquet`;
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(String(res.status));
        await db.registerFileBuffer(reg, new Uint8Array(await res.arrayBuffer()));
      } catch {
        await db.registerFileURL(reg, url, duckdb.DuckDBDataProtocol.HTTP, false);
      }
    }),
  );
  const conn = await db.connect();
  for (const s of new Set(TABLES.map((t) => t.schema))) await conn.query(`CREATE SCHEMA IF NOT EXISTS ${s}`);
  for (const t of TABLES) {
    await conn.query(`CREATE OR REPLACE VIEW ${t.schema}.${t.name} AS SELECT * FROM read_parquet('${t.schema}__${t.name}.parquet')`);
  }
  await conn.close();
  return db;
}

export function getDB(): Promise<duckdb.AsyncDuckDB> {
  if (!ready) ready = init();
  return ready;
}

// Warm the engine as soon as this module is imported on the client, so the WASM
// download + init overlaps with hydration instead of waiting for the first query.
if (typeof window !== "undefined") void getDB().catch(() => {});

// BigInt → Number so React/Recharts and arithmetic work on the results.
function clean<T extends Record<string, unknown>>(row: T): T {
  const out: Record<string, unknown> = {};
  for (const k in row) {
    const v = row[k];
    out[k] = typeof v === "bigint" ? Number(v) : v;
  }
  return out as T;
}

export async function query<T = Record<string, unknown>>(sql: string): Promise<T[]> {
  pending++; everStarted = true; emitLoad();
  try {
    const db = await getDB();
    const conn = await db.connect();
    try {
      const res = await conn.query(sql);
      return (res.toArray() as Array<{ toJSON: () => T }>).map((r) => clean(r.toJSON() as Record<string, unknown>) as T);
    } finally {
      await conn.close();
    }
  } finally {
    pending--;
    if (pending === 0) settledOnce = true;
    emitLoad();
  }
}
