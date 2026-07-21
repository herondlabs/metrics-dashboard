"use client";

import { useEffect, useState } from "react";
import { query } from "./duckdb";

// Web3 North Star: NSM = distinct anon_token (tier-1 browsing ∪ wallet), rolling 30d.
// Every block states its identity system: 'anon' (device) or 'user_id' (account).
export type NsHeadline = {
  nsm_30d: number; browsing_30d: number; wallet_30d: number; both_30d: number;
  browsing_only_30d: number; wallet_only_30d: number;
  mau_30d: number; nsm_pct: number; nsm_total: number; mau_total: number;
};
export type NsWeekly = { week: string; nsm: number; browsing: number; wallet: number };
export type NsFunnelRow = {
  layer_order: number; layer_key: string; label: string;
  users: number | null; id_system: string; status: "live" | "pending";
};
export type NsQwaWeek = { week: string; verified: number; funded: number; wallet_created: number };
export type NsFlowMonth = {
  month: string; nsm: number; new_users: number; retained: number;
  resurrected: number; churned_prev: number;
};
export type NsCat = { category: string; anons: number };
export type NorthStar = {
  headline: NsHeadline; weekly: NsWeekly[]; funnel: NsFunnelRow[];
  qwa: NsQwaWeek[]; flow: NsFlowMonth[]; category: NsCat[];
};

// Static sizing from WEB3_AUDIENCE_ANALYSIS.md (tier-2 co-visitation model).
// Refresh monthly together with reports/web3-audience/tier2_covisit.csv.
export const MODELED = { total: 4470, tier1AtAnalysis: 1370, asOf: "2026-07-21" };

const EMPTY: NsHeadline = {
  nsm_30d: 0, browsing_30d: 0, wallet_30d: 0, both_30d: 0, browsing_only_30d: 0,
  wallet_only_30d: 0, mau_30d: 0, nsm_pct: 0, nsm_total: 0, mau_total: 0,
};

export async function loadNorthStar(): Promise<NorthStar> {
  const [headline, weekly, funnel, qwa, flow, category] = await Promise.all([
    query<NsHeadline>(`SELECT * FROM herond_us.web3_ns_headline`),
    query<NsWeekly>(`SELECT strftime(week, '%Y-%m-%d') AS week, nsm, browsing, wallet FROM herond_us.web3_ns_weekly ORDER BY week`),
    query<NsFunnelRow>(`SELECT layer_order, layer_key, label, users, id_system, status FROM herond_us.web3_ns_funnel ORDER BY layer_order`),
    query<NsQwaWeek>(`SELECT strftime(week, '%Y-%m-%d') AS week, verified, funded, wallet_created FROM herond_us.web3_ns_qwa ORDER BY week`),
    query<NsFlowMonth>(`SELECT strftime(month, '%Y-%m-%d') AS month, nsm, new_users, retained, resurrected, churned_prev FROM herond_us.web3_ns_flow ORDER BY month`),
    query<NsCat>(`SELECT category, anons FROM herond_us.web3_audience_category ORDER BY anons DESC`),
  ]);
  return { headline: headline[0] ?? EMPTY, weekly, funnel, qwa, flow, category };
}

export function useWeb3NorthStar() {
  const [data, setData] = useState<NorthStar | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    loadNorthStar().then(setData).catch((e) => setError(String(e?.message ?? e)));
  }, []);
  return { data, error };
}
