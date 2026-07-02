"use client";

import { useEffect, useState } from "react";
import { query } from "./duckdb";

// Web3 Audience + Web3 wallet owner, from the domain_view event (live ~2026-06-30) via
// anon_token, excluding Herond's own domains. Denominator for the audience % = distinct
// anon that browsed >=1 external (non-Herond) domain.
export type Web3Metrics = {
  web3_daily: number; web3_weekly: number; web3_monthly: number; web3_total: number;
  external_total: number; non_web3_total: number; web3_pct: number; web3_over_nonweb3_pct: number;
  herond_owner: number; extension_owner: number; wallet_owner_total: number;
  domain_anon_total: number; wallet_owner_pct: number;
};
export type Web3Cat = { category: string; anons: number; visits: number };
export type Web3Daily = { period: string; web3_anon: number; external_anon: number };
export type Web3 = { metrics: Web3Metrics; category: Web3Cat[]; daily: Web3Daily[] };

const EMPTY: Web3Metrics = {
  web3_daily: 0, web3_weekly: 0, web3_monthly: 0, web3_total: 0, external_total: 0, non_web3_total: 0,
  web3_pct: 0, web3_over_nonweb3_pct: 0, herond_owner: 0, extension_owner: 0, wallet_owner_total: 0,
  domain_anon_total: 0, wallet_owner_pct: 0,
};

export async function loadWeb3(): Promise<Web3> {
  const [metrics, category, daily] = await Promise.all([
    query<Web3Metrics>(`SELECT * FROM herond_us.web3_metrics`),
    query<Web3Cat>(`SELECT category, anons, visits FROM herond_us.web3_audience_category ORDER BY anons DESC`),
    query<Web3Daily>(`SELECT strftime(date, '%Y-%m-%d') AS period, web3_anon, external_anon FROM herond_us.web3_audience_daily ORDER BY date`),
  ]);
  return { metrics: metrics[0] ?? EMPTY, category, daily };
}

export function useWeb3() {
  const [data, setData] = useState<Web3 | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    loadWeb3().then(setData).catch((e) => setError(String(e?.message ?? e)));
  }, []);
  return { data, error };
}
