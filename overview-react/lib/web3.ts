"use client";

import { useEffect, useState } from "react";
import { query } from "./duckdb";

// Web3 Audience measured from the `domain_view` event (live ~2026-06-30), excluding
// Herond's own domains. Denominator = distinct anon_token that browsed >=1 external
// (non-Herond) domain in the window; numerator = those that hit >=1 web3 domain.
export type Web3Summary = { total_anon: number; web3_anon: number; web3_pct: number };
export type Web3Cat = { category: string; anons: number; visits: number };
export type Web3 = { summary: Web3Summary; category: Web3Cat[] };

export async function loadWeb3(): Promise<Web3> {
  const [summary, category] = await Promise.all([
    query<Web3Summary>(`SELECT total_anon, web3_anon, web3_pct FROM herond_us.web3_audience`),
    query<Web3Cat>(`SELECT category, anons, visits FROM herond_us.web3_audience_category ORDER BY anons DESC`),
  ]);
  return { summary: summary[0] ?? { total_anon: 0, web3_anon: 0, web3_pct: 0 }, category };
}

export function useWeb3() {
  const [data, setData] = useState<Web3 | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    loadWeb3().then(setData).catch((e) => setError(String(e?.message ?? e)));
  }, []);
  return { data, error };
}
