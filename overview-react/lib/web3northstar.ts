"use client";

import { useEffect, useState } from "react";
import { query } from "./duckdb";

// Web3 North Star: NSM = distinct anon_token (tier-1 browsing ∪ wallet), rolling 30d.
// Every block states its identity system: 'anon' (device) or 'user_id' (account).
export type NsHeadline = {
  nsm_30d: number; browsing_30d: number; wallet_30d: number; both_30d: number;
  browsing_only_30d: number; wallet_only_30d: number;
  mau_30d: number; nsm_pct: number; nsm_total: number; mau_total: number;
  // Potential layer: herond.org visitors counted 100% + tier-2 co-visitation estimate.
  herond_only_30d: number; tier2_weighted_30d: number; potential_30d: number;
};
export type NsWeekly = {
  week: string; nsm: number; browsing: number; wallet: number;
  herond_only: number; tier2_weighted: number; audience: number;
};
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
export type NsTopDomain = { domain: string; users: number; views: number };
export type NsPlatform = { platform_group: string; users: number };
export type NsGeo = { country: string; users: number; pct_share: number };
export type NorthStar = {
  headline: NsHeadline; weekly: NsWeekly[]; funnel: NsFunnelRow[];
  qwa: NsQwaWeek[]; flow: NsFlowMonth[]; category: NsCat[]; topDomains: NsTopDomain[];
  platform: NsPlatform[]; desktopGeo: NsGeo[]; mobileGeo: NsGeo[];
};

// Whitelist composition — GENERATED from reports/web3-audience/web3_domain_whitelist.csv
// by `node scripts/gen-web3-allowlist.mjs` (same run that splices the SQL allowlists).
// Never hand-edit between the GEN markers.
// WEB3_GEN_WHITELIST_START
export const WHITELIST = { total: 773, curated: 156, keyword: 617, asOf: "2026-07-22" };
// WEB3_GEN_WHITELIST_END

// Tier-2 sites and their MEASURED web3 share (co-visitation): of this site's visitors,
// what % also visited >=1 tier-1 crypto site. Baseline across ALL users = 2.1% — a site
// far above baseline carries real web3 content. Source: reports/web3-audience/
// tier2_covisit.csv (analysis 2026-07-22, window 2026-06-01→07-21). Refresh monthly.
// herond.org is NOT here: the Potential number counts it 100% by product decision.
// WEB3_GEN_TIER2_START
export const TIER2_BASELINE_PCT = 2.1;

// Herond-owned surfaces are counted 100% into Potential (explicit domain list in
// web3_ns_headline.sql). Their measured co-visit rate — the share of herond.org
// visitors who also browse other crypto sites — from tier2_covisit.csv (herond.org row).
export const HEROND_SURFACE = { covisitPct: 4.2, asOf: "2026-07-22" };
export const TIER2_COVISIT: { domain: string; users: number; pct: number }[] = [
  { domain: "investing.com", users: 26, pct: 73.1 },
  { domain: "cnbc.com", users: 8, pct: 50 },
  { domain: "tradingeconomics.com", users: 6, pct: 50 },
  { domain: "stackoverflow.com", users: 20, pct: 45 },
  { domain: "forbes.com", users: 14, pct: 42.9 },
  { domain: "substack.com", users: 45, pct: 37.8 },
  { domain: "medium.com", users: 86, pct: 37.2 },
  { domain: "discord.com", users: 1009, pct: 34.1 },
  { domain: "bloomberg.com", users: 9, pct: 33.3 },
  { domain: "claude.ai", users: 225, pct: 29.3 },
  { domain: "vietstock.vn", users: 7, pct: 28.6 },
  { domain: "stackexchange.com", users: 7, pct: 28.6 },
  { domain: "telegram.org", users: 586, pct: 25.1 },
  { domain: "cafef.vn", users: 28, pct: 25 },
  { domain: "chatgpt.com", users: 904, pct: 23 },
  { domain: "github.com", users: 712, pct: 21.6 },
  { domain: "vnexpress.net", users: 122, pct: 19.7 },
  { domain: "x.com", users: 4207, pct: 12.9 },
  { domain: "instagram.com", users: 1624, pct: 11.7 },
  { domain: "t.me", users: 3096, pct: 10.8 },
  { domain: "reddit.com", users: 1121, pct: 10.2 },
  { domain: "quora.com", users: 143, pct: 9.8 },
  { domain: "facebook.com", users: 2920, pct: 9.6 },
  { domain: "tiktok.com", users: 1886, pct: 9.5 },
  { domain: "wikipedia.org", users: 898, pct: 7.9 },
  { domain: "yahoo.com", users: 373, pct: 7.8 },
  { domain: "youtube.com", users: 7981, pct: 7.6 },
  { domain: "reuters.com", users: 14, pct: 7.1 },
  { domain: "t.co", users: 6045, pct: 6.4 },
  { domain: "bing.com", users: 464, pct: 5.4 },
  { domain: "twitter.com", users: 1328, pct: 4.9 },
  { domain: "duckduckgo.com", users: 1018, pct: 3.4 },
  { domain: "google.com", users: 46582, pct: 2.5 },
];
// WEB3_GEN_TIER2_END

const EMPTY: NsHeadline = {
  nsm_30d: 0, browsing_30d: 0, wallet_30d: 0, both_30d: 0, browsing_only_30d: 0,
  wallet_only_30d: 0, mau_30d: 0, nsm_pct: 0, nsm_total: 0, mau_total: 0,
  herond_only_30d: 0, tier2_weighted_30d: 0, potential_30d: 0,
};

export async function loadNorthStar(): Promise<NorthStar> {
  const [headline, weekly, funnel, qwa, flow, category, topDomains, platform, desktopGeo, mobileGeo] = await Promise.all([
    query<NsHeadline>(`SELECT * FROM herond_us.web3_ns_headline`),
    query<NsWeekly>(`SELECT strftime(week, '%Y-%m-%d') AS week, nsm, browsing, wallet, herond_only, tier2_weighted, audience FROM herond_us.web3_ns_weekly ORDER BY week`),
    query<NsFunnelRow>(`SELECT layer_order, layer_key, label, users, id_system, status FROM herond_us.web3_ns_funnel ORDER BY layer_order`),
    query<NsQwaWeek>(`SELECT strftime(week, '%Y-%m-%d') AS week, verified, funded, wallet_created FROM herond_us.web3_ns_qwa ORDER BY week`),
    query<NsFlowMonth>(`SELECT strftime(month, '%Y-%m-%d') AS month, nsm, new_users, retained, resurrected, churned_prev FROM herond_us.web3_ns_flow ORDER BY month`),
    // Population = exactly the Confirmed browsing arm (tier-1 whitelist, 30d) — the old
    // web3_audience_category (keyword regex) described a different, wider population.
    query<NsCat>(`SELECT category, anons FROM herond_us.web3_ns_category ORDER BY anons DESC`),
    query<NsTopDomain>(`SELECT domain, users, views FROM herond_us.web3_ns_top_domains ORDER BY users DESC`),
    query<NsPlatform>(`SELECT platform_group, users FROM herond_us.web3_ns_platform ORDER BY users DESC`),
    query<NsGeo>(`SELECT country, users, pct_share FROM herond_us.web3_ns_desktop_geo ORDER BY users DESC`),
    query<NsGeo>(`SELECT country, users, pct_share FROM herond_apac.mobile_geo_top ORDER BY users DESC`),
  ]);
  return { headline: headline[0] ?? EMPTY, weekly, funnel, qwa, flow, category, topDomains, platform, desktopGeo, mobileGeo };
}

export function useWeb3NorthStar() {
  const [data, setData] = useState<NorthStar | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    loadNorthStar().then(setData).catch((e) => setError(String(e?.message ?? e)));
  }, []);
  return { data, error };
}
