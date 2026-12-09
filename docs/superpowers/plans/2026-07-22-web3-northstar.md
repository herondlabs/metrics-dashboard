# Web3 North Star Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the `/north-star` page around NSM = Web3 Audience (tier-1 browsing ∪ wallet, deduped on `anon_token`), with funnel L1→L6, QWA layer, weekly trend, and a live/pending conditions panel — per approved spec `docs/superpowers/specs/2026-07-22-web3-northstar-design.md`.

**Architecture:** BigQuery source SQL (Evidence pipeline, `sources/herond_us/`) → parquet in `overview-react/public/data/` → DuckDB-WASM views → client React page. Tier-1 allowlist lives in `reports/web3-audience/web3_domain_whitelist.csv` and is spliced into SQL files by a generator script between marker comments.

**Tech Stack:** Next.js 16 App Router (client components), DuckDB-WASM, Recharts, Tailwind + existing `components/ui/*`, BigQuery via Evidence sources + `bq` CLI for verification.

## Global Constraints

- Branch: all work on `feat/web3-northstar` (created from `vuzero`).
- Identity axis: NSM & funnel browsing metrics count `COUNT(DISTINCT anon_token)`; QWA counts `COUNT(DISTINCT user_id)`. Every UI card must display its ID system label (`anon` / `user_id`).
- Tier-1 only in NSM. Tier-2 is modeled sizing only (static constant, not queried).
- Windows: headline = rolling 30d; trend = ISO week (`DATE_TRUNC(d, ISOWEEK)`); all UTC. `domain_view` history capped at 180d.
- Unique users only — never event counts in NSM metrics.
- Dashboard copy in English (matches existing pages). No `console.log`. Files < 800 lines.
- Repo has NO unit-test runner; do not add one. Verification per task = `bq` query runs (SQL), `npm run typecheck` (TS), `npm run build`, and browser screenshot QA — matching repo conventions.
- `bq` invocations: always `--project_id=herond-browser-prod --location=US --use_legacy_sql=false`.
- The generator script must be run after ANY edit to allowlist CSV or to the marker blocks; generated blocks are committed (CI has no generator step).

---

### Task 1: Branch, allowlist generator, headline + weekly source SQL

**Files:**
- Create: `scripts/gen-web3-allowlist.mjs`
- Create: `sources/herond_us/web3_ns_headline.sql`
- Create: `sources/herond_us/web3_ns_weekly.sql`

**Interfaces:**
- Produces: marker convention `-- WEB3_TIER1_START` / `-- WEB3_TIER1_END` used by Tasks 1–2 SQL; generator command `node scripts/gen-web3-allowlist.mjs`.
- Produces (parquet columns): `web3_ns_headline` single row `{nsm_30d, browsing_30d, wallet_30d, both_30d, browsing_only_30d, wallet_only_30d, mau_30d, nsm_pct, nsm_total, mau_total}`; `web3_ns_weekly` rows `{week (DATE), nsm, browsing, wallet}`.

- [ ] **Step 1: Create the branch**

```bash
cd /Users/cloud.tran/Documents/Claude/herond-metrics-dashboard
git checkout -b feat/web3-northstar vuzero
```

- [ ] **Step 2: Write `sources/herond_us/web3_ns_headline.sql`**

The `IN (...)` list between markers is placeholder; the generator fills it in Step 4.

```sql
-- Source: Web3 North Star headline — NSM = distinct anon_token that browsed >=1 tier-1
-- web3 domain OR used the wallet (wallet_status wallet_present=true / wallet_connect),
-- deduped union on anon_token. Rolling 30d + all-time (180d cap). Page: /north-star.
-- Tier-1 allowlist is GENERATED from reports/web3-audience/web3_domain_whitelist.csv —
-- edit the CSV then run `node scripts/gen-web3-allowlist.mjs`; never hand-edit the list.
WITH dv AS (
  SELECT (SELECT value FROM UNNEST(parameters) WHERE key='anon_token') AS anon,
         LOWER((SELECT value FROM UNNEST(parameters) WHERE key='domain')) AS domain,
         DATE(event_timestamp) AS d
  FROM `herond-browser-prod.analytics.events`
  WHERE event_name='domain_view'
    AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 180 DAY)
),
we AS (
  SELECT (SELECT value FROM UNNEST(parameters) WHERE key='anon_token') AS anon,
         DATE(event_timestamp) AS d
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 180 DAY)
    AND ((event_name='wallet_status'
          AND (SELECT value FROM UNNEST(parameters) WHERE key='wallet_present')='true')
         OR event_name='wallet_connect')
    AND (SELECT value FROM UNNEST(parameters) WHERE key='anon_token') IS NOT NULL
),
t1 AS (
  SELECT anon, d FROM dv
  WHERE domain IN (
-- WEB3_TIER1_START
'binance.com'
-- WEB3_TIER1_END
  )
),
per_anon AS (
  SELECT anon,
    LOGICAL_OR(src='b' AND d >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)) AS b30,
    LOGICAL_OR(src='w' AND d >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)) AS w30,
    LOGICAL_OR(TRUE) AS ever
  FROM (
    SELECT anon, d, 'b' AS src FROM t1
    UNION ALL
    SELECT anon, d, 'w' AS src FROM we
  )
  WHERE anon IS NOT NULL AND anon != ''
  GROUP BY anon
),
mau AS (
  SELECT
    COUNT(DISTINCT IF(d >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY), anon, NULL)) AS mau_30d,
    COUNT(DISTINCT anon) AS mau_total
  FROM dv WHERE anon IS NOT NULL AND anon != '' AND domain IS NOT NULL AND domain != ''
)
SELECT
  COUNTIF(b30 OR w30)            AS nsm_30d,
  COUNTIF(b30)                   AS browsing_30d,
  COUNTIF(w30)                   AS wallet_30d,
  COUNTIF(b30 AND w30)           AS both_30d,
  COUNTIF(b30 AND NOT w30)       AS browsing_only_30d,
  COUNTIF(w30 AND NOT b30)       AS wallet_only_30d,
  (SELECT mau_30d FROM mau)      AS mau_30d,
  ROUND(COUNTIF(b30 OR w30) * 100.0 / NULLIF((SELECT mau_30d FROM mau), 0), 1) AS nsm_pct,
  COUNTIF(ever)                  AS nsm_total,
  (SELECT mau_total FROM mau)    AS mau_total
FROM per_anon
```

- [ ] **Step 3: Write `sources/herond_us/web3_ns_weekly.sql`**

```sql
-- Source: Web3 North Star weekly trend — NSM union per ISO week (Mon–Sun), same
-- definition as web3_ns_headline. Excludes the in-progress week. Page: /north-star.
-- Tier-1 allowlist GENERATED — edit CSV + run `node scripts/gen-web3-allowlist.mjs`.
WITH dv AS (
  SELECT (SELECT value FROM UNNEST(parameters) WHERE key='anon_token') AS anon,
         LOWER((SELECT value FROM UNNEST(parameters) WHERE key='domain')) AS domain,
         DATE(event_timestamp) AS d
  FROM `herond-browser-prod.analytics.events`
  WHERE event_name='domain_view'
    AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 180 DAY)
),
we AS (
  SELECT (SELECT value FROM UNNEST(parameters) WHERE key='anon_token') AS anon,
         DATE(event_timestamp) AS d
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 180 DAY)
    AND ((event_name='wallet_status'
          AND (SELECT value FROM UNNEST(parameters) WHERE key='wallet_present')='true')
         OR event_name='wallet_connect')
    AND (SELECT value FROM UNNEST(parameters) WHERE key='anon_token') IS NOT NULL
),
u AS (
  SELECT anon, d, 'b' AS src FROM dv
  WHERE domain IN (
-- WEB3_TIER1_START
'binance.com'
-- WEB3_TIER1_END
  )
  UNION ALL
  SELECT anon, d, 'w' AS src FROM we
)
SELECT
  DATE_TRUNC(d, ISOWEEK)                                   AS week,
  COUNT(DISTINCT anon)                                     AS nsm,
  COUNT(DISTINCT IF(src='b', anon, NULL))                  AS browsing,
  COUNT(DISTINCT IF(src='w', anon, NULL))                  AS wallet
FROM u
WHERE anon IS NOT NULL AND anon != ''
  AND DATE_TRUNC(d, ISOWEEK) < DATE_TRUNC(CURRENT_DATE(), ISOWEEK)
GROUP BY week
ORDER BY week
```

- [ ] **Step 4: Write `scripts/gen-web3-allowlist.mjs`**

```js
// Splice the tier-1 domain allowlist (from reports/web3-audience/web3_domain_whitelist.csv)
// into every SQL file that carries WEB3_TIER1_START/END markers. Single source of truth:
// the CSV. Run after any CSV change: `node scripts/gen-web3-allowlist.mjs`.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const CSV = `${root}reports/web3-audience/web3_domain_whitelist.csv`;
const TARGETS = [
  `${root}sources/herond_us/web3_ns_headline.sql`,
  `${root}sources/herond_us/web3_ns_weekly.sql`,
  `${root}sources/herond_us/web3_ns_funnel.sql`,
  `${root}sources/herond_us/web3_ns_flow.sql`,
];
const START = "-- WEB3_TIER1_START";
const END = "-- WEB3_TIER1_END";

const rows = readFileSync(CSV, "utf8").trim().split("\n").slice(1);
const domains = rows
  .map((r) => r.split(","))
  .filter((c) => c[1] === "1")
  .map((c) => c[0].toLowerCase())
  .filter((d, i, a) => d && a.indexOf(d) === i)
  .sort();
if (domains.length < 100) throw new Error(`suspiciously few tier-1 domains: ${domains.length}`);

// SQL literal list, wrapped ~8 domains per line for readable diffs.
const lines = [];
for (let i = 0; i < domains.length; i += 8) {
  lines.push(domains.slice(i, i + 8).map((d) => `'${d.replace(/'/g, "")}'`).join(",") + (i + 8 < domains.length ? "," : ""));
}
const block = `${START}\n${lines.join("\n")}\n${END}`;

for (const file of TARGETS) {
  let src;
  try { src = readFileSync(file, "utf8"); } catch { continue; } // later tasks create the rest
  const re = new RegExp(`${START}[\\s\\S]*?${END}`);
  if (!re.test(src)) throw new Error(`no marker block in ${file}`);
  writeFileSync(file, src.replace(re, block));
  console.warn(`[gen-web3-allowlist] ${file.split("/").pop()}: ${domains.length} tier-1 domains`);
}
```

- [ ] **Step 5: Run the generator and eyeball the splice**

```bash
node scripts/gen-web3-allowlist.mjs
grep -c "'" sources/herond_us/web3_ns_headline.sql
```
Expected: warns `web3_ns_headline.sql: 773 tier-1 domains` (and weekly); grep count > 700. The two missing TARGETS are skipped silently (created in Task 2).

- [ ] **Step 6: Verify both queries run on BigQuery**

```bash
bq query --project_id=herond-browser-prod --location=US --use_legacy_sql=false --format=csv < sources/herond_us/web3_ns_headline.sql
bq query --project_id=herond-browser-prod --location=US --use_legacy_sql=false --format=csv < sources/herond_us/web3_ns_weekly.sql | head -6
```
Expected: headline returns 1 row; `nsm_30d` in the 1,300–2,500 range (tier-1 ≈1,370 + wallet-anon floor), `mau_30d` ≈ 55k–70k, `nsm_pct` ≈ 2–4. Weekly returns ~3 complete weeks with `nsm` in the 300–900 range. If `nsm_30d` deviates wildly (e.g. >10k), the allowlist splice is wrong — stop and inspect.

- [ ] **Step 7: Commit**

```bash
git add scripts/gen-web3-allowlist.mjs sources/herond_us/web3_ns_headline.sql sources/herond_us/web3_ns_weekly.sql
git commit -m "feat(sources): web3 north-star headline + weekly union, generated tier-1 allowlist"
```

---

### Task 2: Funnel, QWA, flow source SQL

**Files:**
- Create: `sources/herond_us/web3_ns_funnel.sql`
- Create: `sources/herond_us/web3_ns_qwa.sql`
- Create: `sources/herond_us/web3_ns_flow.sql`

**Interfaces:**
- Consumes: marker convention + generator from Task 1.
- Produces (parquet columns): `web3_ns_funnel` rows `{layer_order (INT), layer_key, label, users (INT, NULL=pending), id_system, status ('live'|'pending')}`; `web3_ns_qwa` rows `{week (DATE), verified (INT), funded (INT), wallet_created (INT)}`; `web3_ns_flow` rows `{month (DATE), nsm, new_users, retained, resurrected, churned_prev}`.

- [ ] **Step 1: Write `sources/herond_us/web3_ns_funnel.sql`**

L2 Exposed is pending (banner events carry no `anon_token` — verified 2026-07-22); L6 Retained QWA is pending (no anon↔user mapping). Their rows still exist so the UI renders the full ladder.

```sql
-- Source: Web3 North Star funnel L1→L6 (30d where live). One row per layer.
-- users NULL + status='pending' = instrumentation gap (see /north-star conditions panel).
-- L1/L3 count anon_token; L4/L5 count user_id — id_system column says which.
-- Tier-1 allowlist GENERATED — edit CSV + run `node scripts/gen-web3-allowlist.mjs`.
WITH dv AS (
  SELECT (SELECT value FROM UNNEST(parameters) WHERE key='anon_token') AS anon,
         LOWER((SELECT value FROM UNNEST(parameters) WHERE key='domain')) AS domain,
         DATE(event_timestamp) AS d
  FROM `herond-browser-prod.analytics.events`
  WHERE event_name='domain_view'
    AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
),
we AS (
  SELECT (SELECT value FROM UNNEST(parameters) WHERE key='anon_token') AS anon
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
    AND ((event_name='wallet_status'
          AND (SELECT value FROM UNNEST(parameters) WHERE key='wallet_present')='true')
         OR event_name='wallet_connect')
    AND (SELECT value FROM UNNEST(parameters) WHERE key='anon_token') IS NOT NULL
),
t1 AS (
  SELECT DISTINCT anon FROM dv
  WHERE domain IN (
-- WEB3_TIER1_START
'binance.com'
-- WEB3_TIER1_END
  )
),
q AS (
  SELECT user_id,
         (SELECT value FROM UNNEST(parameters) WHERE key='task_id') AS task_id
  FROM `herond-browser-prod.analytics.events`
  WHERE event_name IN ('complete_quest','claim_quest')
    AND (SELECT value FROM UNNEST(parameters) WHERE key='status')='success'
    AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
    AND user_id IS NOT NULL AND user_id NOT IN ('','0')
)
SELECT 1 AS layer_order, 'mau' AS layer_key, 'Browser MAU (domain_view tracked)' AS label,
       (SELECT COUNT(DISTINCT anon) FROM dv WHERE anon IS NOT NULL AND anon != '') AS users,
       'anon' AS id_system, 'live' AS status
UNION ALL
SELECT 2, 'exposed', 'Exposed to web3 surface', NULL, 'anon', 'pending'
UNION ALL
SELECT 3, 'nsm', 'Web3 Audience (tier-1 ∪ wallet)',
       (SELECT COUNT(DISTINCT anon) FROM (SELECT anon FROM t1 UNION ALL SELECT anon FROM we) WHERE anon IS NOT NULL AND anon != ''),
       'anon', 'live'
UNION ALL
SELECT 4, 'wallet_created', 'Wallet created (quest-verified)',
       (SELECT COUNT(DISTINCT user_id) FROM q WHERE task_id='task_create_keyless_wallet'),
       'user_id', 'live'
UNION ALL
SELECT 5, 'qwa', 'QWA verified (wallet ∪ deposit ∪ swap)',
       (SELECT COUNT(DISTINCT user_id) FROM q
        WHERE task_id IN ('task_create_keyless_wallet','task_first_deposit','task_first_swap','task_daily_send_swap','task_onboarding_swap')),
       'user_id', 'live'
UNION ALL
SELECT 6, 'retained_qwa', 'Retained QWA (D7/D30)', NULL, 'user_id', 'pending'
ORDER BY layer_order
```

- [ ] **Step 2: Write `sources/herond_us/web3_ns_qwa.sql`**

```sql
-- Source: QWA verified/funded per ISO week (quest completions, status=success, by user_id).
-- verified = wallet ∪ deposit ∪ swap; funded = deposit ∪ swap. Excludes in-progress week.
-- Window: 180d. Page: /north-star.
WITH q AS (
  SELECT user_id,
         (SELECT value FROM UNNEST(parameters) WHERE key='task_id') AS task_id,
         DATE_TRUNC(DATE(event_timestamp), ISOWEEK) AS week
  FROM `herond-browser-prod.analytics.events`
  WHERE event_name IN ('complete_quest','claim_quest')
    AND (SELECT value FROM UNNEST(parameters) WHERE key='status')='success'
    AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 180 DAY)
    AND user_id IS NOT NULL AND user_id NOT IN ('','0')
)
SELECT week,
  COUNT(DISTINCT IF(task_id IN ('task_create_keyless_wallet','task_first_deposit','task_first_swap','task_daily_send_swap','task_onboarding_swap'), user_id, NULL)) AS verified,
  COUNT(DISTINCT IF(task_id IN ('task_first_deposit','task_first_swap','task_daily_send_swap','task_onboarding_swap'), user_id, NULL)) AS funded,
  COUNT(DISTINCT IF(task_id='task_create_keyless_wallet', user_id, NULL)) AS wallet_created
FROM q
WHERE week < DATE_TRUNC(CURRENT_DATE(), ISOWEEK)
GROUP BY week
ORDER BY week
```

- [ ] **Step 3: Write `sources/herond_us/web3_ns_flow.sql`**

```sql
-- Source: Web3 North Star growth accounting — per calendar month, NSM members split into
-- new (first month ever) / retained (also in prior month) / resurrected (seen before, not
-- prior month); churned_prev = prior-month members missing this month. anon_token basis.
-- domain_view live 2026-06-30 → first meaningful month = 2026-07; UI keeps this locked
-- until >=2 complete months exist. Excludes in-progress month from churn math client-side.
-- Tier-1 allowlist GENERATED — edit CSV + run `node scripts/gen-web3-allowlist.mjs`.
WITH dv AS (
  SELECT (SELECT value FROM UNNEST(parameters) WHERE key='anon_token') AS anon,
         LOWER((SELECT value FROM UNNEST(parameters) WHERE key='domain')) AS domain,
         DATE(event_timestamp) AS d
  FROM `herond-browser-prod.analytics.events`
  WHERE event_name='domain_view'
    AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 180 DAY)
),
we AS (
  SELECT (SELECT value FROM UNNEST(parameters) WHERE key='anon_token') AS anon,
         DATE(event_timestamp) AS d
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 180 DAY)
    AND ((event_name='wallet_status'
          AND (SELECT value FROM UNNEST(parameters) WHERE key='wallet_present')='true')
         OR event_name='wallet_connect')
    AND (SELECT value FROM UNNEST(parameters) WHERE key='anon_token') IS NOT NULL
),
m AS (
  SELECT DISTINCT anon, DATE_TRUNC(d, MONTH) AS month
  FROM (
    SELECT anon, d FROM dv
    WHERE domain IN (
-- WEB3_TIER1_START
'binance.com'
-- WEB3_TIER1_END
    )
    UNION ALL
    SELECT anon, d FROM we
  )
  WHERE anon IS NOT NULL AND anon != ''
),
labeled AS (
  SELECT month, anon,
    MIN(month) OVER (PARTITION BY anon) AS first_month,
    LAG(month) OVER (PARTITION BY anon ORDER BY month) AS prev_month,
    LEAD(month) OVER (PARTITION BY anon ORDER BY month) AS next_month
  FROM m
),
agg AS (
  SELECT month,
    COUNT(DISTINCT anon) AS nsm,
    COUNT(DISTINCT IF(month = first_month, anon, NULL)) AS new_users,
    COUNT(DISTINCT IF(prev_month = DATE_SUB(month, INTERVAL 1 MONTH), anon, NULL)) AS retained,
    COUNT(DISTINCT IF(month != first_month AND (prev_month IS NULL OR prev_month != DATE_SUB(month, INTERVAL 1 MONTH)), anon, NULL)) AS resurrected,
    -- churned AFTER this month = members with no row in month+1 (window fn — BigQuery
    -- rejects the correlated-subquery formulation of "prev-month members missing now").
    COUNT(DISTINCT IF(next_month IS NULL OR next_month != DATE_ADD(month, INTERVAL 1 MONTH), anon, NULL)) AS churned_after
  FROM labeled
  GROUP BY month
)
SELECT month, nsm, new_users, retained, resurrected,
  IFNULL(LAG(churned_after) OVER (ORDER BY month), 0) AS churned_prev
FROM agg
ORDER BY month
```

- [ ] **Step 4: Re-run the generator to fill the two new marker blocks**

```bash
node scripts/gen-web3-allowlist.mjs
```
Expected: warns for all 4 files, 773 domains each.

- [ ] **Step 5: Verify all three queries on BigQuery**

```bash
bq query --project_id=herond-browser-prod --location=US --use_legacy_sql=false --format=csv < sources/herond_us/web3_ns_funnel.sql
bq query --project_id=herond-browser-prod --location=US --use_legacy_sql=false --format=csv < sources/herond_us/web3_ns_qwa.sql | tail -5
bq query --project_id=herond-browser-prod --location=US --use_legacy_sql=false --format=csv < sources/herond_us/web3_ns_flow.sql
```
Expected: funnel = 6 rows, layers 2 & 6 have empty `users`; `qwa` weekly rows with verified ≥ funded, cumulative magnitudes consistent with 855/351 all-time; flow = 1–2 month rows (Jun partial, Jul).

- [ ] **Step 6: Commit**

```bash
git add sources/herond_us/web3_ns_funnel.sql sources/herond_us/web3_ns_qwa.sql sources/herond_us/web3_ns_flow.sql
git commit -m "feat(sources): web3 north-star funnel, qwa weekly, growth-accounting flow"
```

---

### Task 3: Materialize parquet, register DuckDB views, data loader

**Files:**
- Modify: `overview-react/lib/duckdb.ts` (TABLES array, after the `web3_audience_daily` entry ~line 72)
- Create: `overview-react/lib/web3northstar.ts`

**Interfaces:**
- Consumes: parquet tables from Tasks 1–2 (column contracts above).
- Produces: `useWeb3NorthStar()` hook returning `{ data: NorthStar | null, error: string | null }` with `NorthStar = { headline, weekly, funnel, qwa, flow, category }`; static const `MODELED`. Consumed by Task 4–6 page sections.

- [ ] **Step 1: Materialize the new sources**

```bash
cd /Users/cloud.tran/Documents/Claude/herond-metrics-dashboard
npm run sources 2>&1 | tail -15
ls .evidence/template/static/data/herond_us/ | grep web3_ns
```
Expected: 5 new dirs (`web3_ns_headline`, `web3_ns_weekly`, `web3_ns_funnel`, `web3_ns_qwa`, `web3_ns_flow`).

- [ ] **Step 2: Register the 5 tables in `overview-react/lib/duckdb.ts`**

Insert after the `web3_audience_daily` entry:

```ts
  // Web3 North Star (/north-star) — NSM union, funnel, QWA, growth accounting.
  { schema: "herond_us", name: "web3_ns_headline" },
  { schema: "herond_us", name: "web3_ns_weekly" },
  { schema: "herond_us", name: "web3_ns_funnel" },
  { schema: "herond_us", name: "web3_ns_qwa" },
  { schema: "herond_us", name: "web3_ns_flow" },
```

- [ ] **Step 3: Create `overview-react/lib/web3northstar.ts`**

```ts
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
```

- [ ] **Step 4: Sync data into the app and typecheck**

```bash
cd overview-react && node scripts/sync-data.mjs && npm run typecheck
```
Expected: `[sync-data] Evidence -> public/data : 98 parquet synced` (93 + 5) and typecheck exits 0.

- [ ] **Step 5: Commit**

```bash
git add overview-react/lib/duckdb.ts overview-react/lib/web3northstar.ts overview-react/public/data
git commit -m "feat(data): register web3 north-star tables + loader hook"
```

---

### Task 4: Page shell — spec card, hero, context rings, route + nav

**Files:**
- Create: `overview-react/components/spec-card.tsx`
- Create: `overview-react/app/north-star/page.tsx` (hero + rings this task; sections appended in Tasks 5–6)
- Modify: `overview-react/components/nav.tsx:9-13`

**Interfaces:**
- Consumes: `useWeb3NorthStar`, `MODELED` from Task 3; `Section`, `ErrorCard`, `fmtNum`, `fmtCompact` from `@/components/dash`; `Card`, `Badge`, `Skeleton` from `@/components/ui/*`.
- Produces: `SpecCard` component `{ label, value, sub?, id: "anon" | "user_id", status?: "live" | "pending", spec: { answers, notThis, formula, source, query?, caveats? }, big? }` — reused by Tasks 5–6.

- [ ] **Step 1: Create `overview-react/components/spec-card.tsx`**

```tsx
"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";

// The standard North Star metric card: number up front, full metric spec one click away
// (meaning → formula → tracking → caveats). Every card names its identity system so no
// number floats without its coordinate system.
export type MetricSpec = {
  answers: string; notThis: string; formula: string; source: string;
  query?: string; caveats?: string;
};

const ID_LABEL: Record<string, string> = { anon: "anon_token · device", user_id: "user_id · account" };

export function SpecCard({ label, value, sub, id, status = "live", spec, big = false }: {
  label: string; value: string; sub?: string; id: "anon" | "user_id";
  status?: "live" | "pending"; spec: MetricSpec; big?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const pending = status === "pending";
  return (
    <Card className={"gap-0 p-5" + (pending ? " border-dashed" : "")}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
        <span className={"rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide " +
          (pending ? "bg-amber-500/12 text-amber-600" : "border border-primary/25 bg-primary/8 text-primary/80")}>
          {pending ? "pending" : ID_LABEL[id]}
        </span>
      </div>
      <div className={(big ? "text-4xl" : "text-2xl") + " mt-1.5 font-bold tracking-tight" + (pending ? " text-muted-foreground/40" : "")}>
        {pending ? "—" : value}
      </div>
      {sub && <div className="mt-1 text-xs leading-relaxed text-muted-foreground">{sub}</div>}
      <button type="button" onClick={() => setOpen(!open)}
        className="mt-2 self-start text-[11px] font-medium text-primary/80 hover:text-primary">
        {open ? "Hide spec ▴" : "Formula & tracking ▾"}
      </button>
      {open && (
        <dl className="mt-2 flex flex-col gap-1.5 border-t pt-2 text-[11.5px] leading-relaxed">
          <div><dt className="inline font-semibold">Answers: </dt><dd className="inline text-muted-foreground">{spec.answers}</dd></div>
          <div><dt className="inline font-semibold">Not this: </dt><dd className="inline text-muted-foreground">{spec.notThis}</dd></div>
          <div><dt className="inline font-semibold">Formula: </dt><dd className="inline font-mono text-[10.5px] text-muted-foreground">{spec.formula}</dd></div>
          <div><dt className="inline font-semibold">Source: </dt><dd className="inline text-muted-foreground">{spec.source}</dd></div>
          {spec.query && (
            <pre className="mt-1 overflow-x-auto rounded-md bg-muted/60 p-2 font-mono text-[10px] leading-snug">{spec.query}</pre>
          )}
          {spec.caveats && <div><dt className="inline font-semibold">Caveats: </dt><dd className="inline text-muted-foreground">{spec.caveats}</dd></div>}
        </dl>
      )}
    </Card>
  );
}
```

- [ ] **Step 2: Create `overview-react/app/north-star/page.tsx` with hero + rings**

```tsx
"use client";

import { Line, LineChart, XAxis, YAxis, CartesianGrid } from "recharts";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Section, ErrorCard, fmtNum, fmtCompact } from "@/components/dash";
import { SpecCard } from "@/components/spec-card";
import { useWeb3NorthStar, MODELED, type NorthStar } from "@/lib/web3northstar";

const NSM_SPEC = {
  answers: "How many distinct Herond browsers are crypto-native right now: browsed ≥1 tier-1 web3 domain OR used the wallet, last 30 days.",
  notThis: "Not a SUM of the two arms — one anon in both counts once. Not tier-2 (x.com etc.) — that is modeled sizing only. Extension wallets not yet instrumented.",
  formula: "COUNT(DISTINCT anon_token): domain_view∈tier1(30d) ∪ wallet_status(present)/wallet_connect(30d)",
  source: "domain_view + wallet_status/wallet_connect · sources/herond_us/web3_ns_headline.sql",
  query: "SELECT COUNT(DISTINCT anon) FROM (tier1_browsing UNION ALL wallet_events) -- full query: web3_ns_headline.sql",
  caveats: "domain_view ships on 2.6.7+ only (ramping). Wallet arm is a floor: most wallet events lack anon_token.",
};

export default function NorthStarPage() {
  const { data, error } = useWeb3NorthStar();
  if (error) return <main className="mx-auto max-w-[1180px] px-6 py-8"><ErrorCard message={error} /></main>;
  return (
    <main className="mx-auto flex max-w-[1180px] flex-col gap-10 px-6 py-8">
      <header>
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
          <span className="h-0.5 w-6 bg-primary" /> North Star · Web3 Audience
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">North Star</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          One number the whole company grows: distinct browsers that touch web3 — browse a
          tier-1 crypto site or use a wallet. Every block below states its formula, its
          tracking source, and its identity system. Deduped union, never a sum.
        </p>
      </header>
      {!data ? <Skeleton className="h-64 w-full" /> : <>
        <Hero d={data} />
        <ContextRings d={data} />
        <FunnelSection d={data} />
        <NsmZoom d={data} />
        <QwaSection d={data} />
        <ConditionsPanel />
      </>}
    </main>
  );
}

function Hero({ d }: { d: NorthStar }) {
  const h = d.headline;
  const trend = d.weekly.map((w) => ({ ...w, label: w.week.slice(5) }));
  return (
    <Section title="The number" hint="rolling 30 days · deduped union on anon_token">
      <div className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
        <SpecCard big label="Web3 Audience · 30d" id="anon" spec={NSM_SPEC}
          value={fmtNum(h.nsm_30d)}
          sub={`${h.nsm_pct}% of ${fmtCompact(h.mau_30d)} tracked browsers · browsing ${fmtCompact(h.browsing_only_30d)} · wallet ${fmtCompact(h.wallet_only_30d)} · both ${fmtCompact(h.both_30d)}`} />
        <Card className="gap-0 p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Weekly trend</div>
          <ChartContainer config={{ nsm: { label: "Web3 Audience", color: "#3373f6" } }} className="mt-3 h-36 w-full">
            <LineChart data={trend} margin={{ left: 0, right: 8, top: 4 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} />
              <YAxis width={36} tickLine={false} axisLine={false} fontSize={11} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line dataKey="nsm" stroke="var(--color-nsm)" strokeWidth={2} dot={false} />
            </LineChart>
          </ChartContainer>
          <div className="mt-2 text-[11px] text-muted-foreground">Complete ISO weeks only · domain_view live since 2026-06-30, read as early signal.</div>
        </Card>
      </div>
    </Section>
  );
}

function ContextRings({ d }: { d: NorthStar }) {
  const nsm = d.headline.nsm_30d;
  const qwaLatest = d.qwa.reduce((s, w) => Math.max(s, w.verified), 0);
  const rings = [
    { key: "modeled", label: `Modeled potential ~${fmtCompact(MODELED.total)}`, cls: "border-dashed border-muted-foreground/40 bg-muted/20", note: `tier-2 co-visitation estimate · as of ${MODELED.asOf} · NOT a KPI` },
    { key: "nsm", label: `★ Web3 Audience ${fmtNum(nsm)}`, cls: "border-primary/50 bg-primary/5", note: "deterministic · tier-1 ∪ wallet · anon" },
    { key: "qwa", label: `QWA verified ${fmtNum(qwaLatest)}/wk peak`, cls: "border-emerald-500/50 bg-emerald-500/5", note: "quest-verified action · user_id" },
  ];
  return (
    <Section title="Where it sits" hint="estimate ⊃ audience ⊃ verified action">
      <div className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
        <Card className="flex flex-col items-stretch gap-2 p-5">
          {rings.map((r, i) => (
            <div key={r.key} className={`rounded-xl border p-3 ${r.cls}`} style={{ marginLeft: i * 24, marginRight: i * 24 }}>
              <div className="text-sm font-semibold">{r.label}</div>
              <div className="text-[11px] text-muted-foreground">{r.note}</div>
            </div>
          ))}
        </Card>
        <Card className="gap-0 p-5 text-sm leading-relaxed text-muted-foreground">
          <div className="text-xs font-medium uppercase tracking-wider">Benchmark</div>
          <p className="mt-2">Wallet-in-browser industry norm: <b className="text-foreground">1–3% of MAU</b> (Brave ≈1%). Herond verified ≈1.3% — on par.</p>
          <p className="mt-2">Vietnam crypto ownership: <b className="text-foreground">17–21%</b> of population. The gap vs our 2.1% browsing baseline is the web2→web3 conversion headroom (H2 strategy).</p>
        </Card>
      </div>
    </Section>
  );
}

// FunnelSection, NsmZoom, QwaSection, ConditionsPanel are added in Tasks 5–6.
function FunnelSection({ d }: { d: NorthStar }) { void d; return null; }
function NsmZoom({ d }: { d: NorthStar }) { void d; return null; }
function QwaSection({ d }: { d: NorthStar }) { void d; return null; }
function ConditionsPanel() { return null; }
```

- [ ] **Step 3: Add the tab to `overview-react/components/nav.tsx`**

Replace the TABS array (keep `/` = Browser Pulse — no route moves; North Star listed first as the flagship tab; making it the literal default route is deferred to a follow-up once the unpushed-production-code conflict (spec §7.1) is resolved):

```ts
const TABS = [
  { href: "/north-star", label: "North Star" },
  { href: "/", label: "Browser Pulse" },
  { href: "/wallet", label: "Wallet" },
  { href: "/herond-point", label: "Herond Point" },
];
```

- [ ] **Step 4: Typecheck + visual check**

```bash
cd overview-react && npm run typecheck
```
Expected: exit 0. Then start the dev preview, open `http://localhost:3001/north-star`, screenshot: hero shows the NSM number with % and breakdown; spec expands on click; rings render nested; nav shows North Star first and highlights it.

- [ ] **Step 5: Commit**

```bash
git add overview-react/components/spec-card.tsx overview-react/app/north-star/page.tsx overview-react/components/nav.tsx
git commit -m "feat(north-star): page shell — hero, context rings, spec cards, nav tab"
```

---

### Task 5: Funnel section + NSM zoom (breakdown, category mix, flow)

**Files:**
- Modify: `overview-react/app/north-star/page.tsx` (replace the `FunnelSection` and `NsmZoom` stubs)

**Interfaces:**
- Consumes: `NorthStar.funnel` (`NsFunnelRow[]`), `NorthStar.category`, `NorthStar.flow`, `SpecCard`.

- [ ] **Step 1: Replace the `FunnelSection` stub**

```tsx
const LAYER_FEATURES: Record<string, string[]> = {
  mau: [], exposed: ["New-tab banner", "points.herond.org"],
  nsm: ["Quest destinations → tier-1", "Tier-2 nurture pool"],
  wallet_created: ["Wallet onboarding funnel"],
  qwa: ["Deposit quest", "Swap quests"],
  retained_qwa: ["Check-in streak", "Leaderboard", "Lucky spin"],
};

function FunnelSection({ d }: { d: NorthStar }) {
  const live = d.funnel.filter((r) => r.users != null);
  return (
    <Section title="The funnel" hint="each edge names the features that push it — the lowest conversion is the work">
      <Card className="gap-0 p-2">
        {d.funnel.map((r, i) => {
          const prevLive = [...d.funnel.slice(0, i)].reverse().find((p) => p.users != null);
          const conv = r.users != null && prevLive?.users ? Math.round((r.users / prevLive.users) * 1000) / 10 : null;
          const width = r.users != null && live[0]?.users ? Math.max(8, (r.users / live[0].users) * 100) : 8;
          return (
            <div key={r.layer_key} className={"flex items-center gap-4 px-3 py-3" + (i > 0 ? " border-t" : "")}>
              <span className="w-6 flex-none text-xs font-bold text-muted-foreground">L{r.layer_order}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className={"text-sm font-medium" + (r.layer_key === "nsm" ? " text-primary" : "")}>{r.label}</span>
                  <span className="rounded-full bg-muted px-1.5 py-px text-[9px] font-semibold uppercase text-muted-foreground">{r.id_system}</span>
                  {r.status === "pending" && <span className="rounded-full bg-amber-500/12 px-1.5 py-px text-[9px] font-bold uppercase text-amber-600">pending</span>}
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                  <div className={"h-full rounded-full " + (r.status === "pending" ? "bg-muted-foreground/25" : r.layer_key === "nsm" ? "bg-primary" : "bg-primary/50")} style={{ width: `${width}%` }} />
                </div>
                {LAYER_FEATURES[r.layer_key].length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {LAYER_FEATURES[r.layer_key].map((f) => (
                      <span key={f} className="rounded-md border px-1.5 py-px text-[10px] text-muted-foreground">{f}</span>
                    ))}
                  </div>
                )}
              </div>
              <div className="w-24 flex-none text-right">
                <div className="text-lg font-bold tabular-nums">{r.users != null ? fmtCompact(r.users) : "—"}</div>
                {conv != null && <div className="text-[11px] tabular-nums text-muted-foreground">{conv}% of L{prevLive!.layer_order}</div>}
              </div>
            </div>
          );
        })}
      </Card>
    </Section>
  );
}
```

- [ ] **Step 2: Replace the `NsmZoom` stub**

```tsx
const CAT_COLORS = ["#3373f6", "#6633ff", "#16c784", "#f59e0b", "#0094c7", "#e0264f", "#a855f7"];

function NsmZoom({ d }: { d: NorthStar }) {
  const h = d.headline;
  const parts = [
    { key: "browsing_only", label: "Browsing only", v: h.browsing_only_30d },
    { key: "both", label: "Browsing + wallet", v: h.both_30d },
    { key: "wallet_only", label: "Wallet only", v: h.wallet_only_30d },
  ];
  const total = Math.max(1, h.nsm_30d);
  const catTotal = Math.max(1, d.category.reduce((s, c) => s + c.anons, 0));
  // Growth accounting needs >=2 COMPLETE calendar months (in-progress month excluded —
  // matches the contract in web3_ns_flow.sql). Gate on completed months, not row count.
  const currentMonth = new Date().toISOString().slice(0, 7);
  const completeFlow = d.flow.filter((m) => m.month.slice(0, 7) < currentMonth);
  const flowReady = completeFlow.length >= 2;
  return (
    <Section title="Inside the NSM" hint="what kind of web3 users we have, and what they browse">
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="gap-0 p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Union breakdown · 30d · anon</div>
          <div className="mt-3 flex h-4 w-full overflow-hidden rounded-full">
            {parts.map((p, i) => (
              <div key={p.key} style={{ width: `${(p.v / total) * 100}%`, background: CAT_COLORS[i] }} />
            ))}
          </div>
          <div className="mt-3 flex flex-col gap-1.5">
            {parts.map((p, i) => (
              <div key={p.key} className="flex items-center gap-2 text-sm">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: CAT_COLORS[i] }} />
                <span className="flex-1">{p.label}</span>
                <span className="font-semibold tabular-nums">{fmtNum(p.v)}</span>
                <span className="w-10 text-right text-xs tabular-nums text-muted-foreground">{Math.round((p.v / total) * 100)}%</span>
              </div>
            ))}
          </div>
          <div className="mt-3 text-[11px] leading-relaxed text-muted-foreground">Wallet arm is a floor (only wallet_status/wallet_connect carry anon_token). Grows as instrumentation lands.</div>
        </Card>
        <Card className="gap-0 p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">What the browsing arm visits · 14d · external tier-1 categories</div>
          <div className="mt-3 flex flex-col">
            {d.category.map((c, i) => (
              <div key={c.category} className={"flex items-center gap-3 py-2" + (i > 0 ? " border-t" : "")}>
                <span className="flex w-28 flex-none items-center gap-2 text-sm">
                  <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: CAT_COLORS[i % CAT_COLORS.length] }} />
                  <span className="truncate">{c.category}</span>
                </span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full rounded-full" style={{ width: `${Math.max(2, (c.anons / catTotal) * 100)}%`, background: CAT_COLORS[i % CAT_COLORS.length] }} />
                </span>
                <span className="w-12 flex-none text-right text-sm font-semibold tabular-nums">{fmtCompact(c.anons)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Card className={"mt-4 gap-0 p-5" + (flowReady ? "" : " border-dashed")}>
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Growth accounting · monthly · new / retained / resurrected / churned</span>
          {!flowReady && <span className="rounded-full bg-amber-500/12 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-600">unlocks ~09/2026 · needs ≥2 complete months</span>}
        </div>
        {flowReady ? (
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-5">
            {(() => { const m = completeFlow[completeFlow.length - 1]; return [
              { l: "NSM", v: m.nsm }, { l: "New", v: m.new_users }, { l: "Retained", v: m.retained },
              { l: "Resurrected", v: m.resurrected }, { l: "Churned (prev)", v: -m.churned_prev },
            ].map((x) => (
              <div key={x.l}>
                <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{x.l}</div>
                <div className={"text-xl font-bold tabular-nums" + (x.v < 0 ? " text-red-500" : "")}>{x.v < 0 ? `−${fmtNum(-x.v)}` : fmtNum(x.v)}</div>
              </div>
            )); })()}
          </div>
        ) : (
          <div className="mt-2 text-sm text-muted-foreground">NSM(t) = NSM(t−1) + new + resurrected − churned. domain_view is live since 2026-06-30 — the first complete comparison lands with the August close.</div>
        )}
      </Card>
    </Section>
  );
}
```

- [ ] **Step 3: Typecheck + visual check**

```bash
cd overview-react && npm run typecheck
```
Expected: exit 0. Reload `/north-star`: funnel shows 6 ladder rows (L2/L6 dashed pending, no bar value), NSM row highlighted; zoom shows stacked union bar + category list; growth accounting card shows the locked state.

- [ ] **Step 4: Commit**

```bash
git add overview-react/app/north-star/page.tsx
git commit -m "feat(north-star): funnel ladder + NSM zoom (union breakdown, categories, flow)"
```

---

### Task 6: QWA section, conditions panel, Browser Pulse trim

**Files:**
- Modify: `overview-react/app/north-star/page.tsx` (replace `QwaSection` + `ConditionsPanel` stubs)
- Modify: `overview-react/app/page.tsx` (Browser Pulse web3 sections → compact link card)

**Interfaces:**
- Consumes: `NorthStar.qwa`, `SpecCard`, Recharts imports already present.

- [ ] **Step 1: Replace the `QwaSection` stub**

```tsx
const QWA_SPEC = {
  answers: "How many users completed a REAL web3 action (create wallet, deposit, swap), quest-verified, per week.",
  notThis: "Not browsing intent. Not raw wallet UI clicks — only quest completions with status=success. Deduped by user_id.",
  formula: "COUNT(DISTINCT user_id): complete_quest/claim_quest · status=success · task ∈ {create_keyless_wallet, first_deposit, first_swap, daily_send_swap, onboarding_swap}",
  source: "quest events · sources/herond_us/web3_ns_qwa.sql",
  caveats: "user_id ≠ anon_token: cannot cross with browsing/retention until ID unification lands (conditions #2).",
};

function QwaSection({ d }: { d: NorthStar }) {
  const trend = d.qwa.map((w) => ({ ...w, label: w.week.slice(5) }));
  return (
    <Section title="Quality core — QWA" hint="QWA = Retained × Web3 Conversion (Leadership Decision #1)">
      <div className="grid gap-4 md:grid-cols-[1fr_1.4fr]">
        <div className="flex flex-col gap-4">
          <SpecCard label="QWA verified · weekly" id="user_id" spec={QWA_SPEC}
            value={fmtNum(trend[trend.length - 1]?.verified ?? 0)}
            sub={`funded ${fmtNum(trend[trend.length - 1]?.funded ?? 0)} (deposit ∪ swap) · latest complete week`} />
          <SpecCard label="Retained QWA · D7/D30" id="user_id" status="pending"
            value="—" sub="Blocked: quest events have no anon_token, browsing has no user_id — see conditions #2."
            spec={{ answers: "Of QWA users, how many come back and act again — the Retained arm of the leadership formula.",
              notThis: "Not browser retention — retention of verified web3 actors specifically.",
              formula: "QWA users in week W with a success action in W+1 (D7) / W+4 (D30)",
              source: "PENDING · needs anon_token↔user_id unification (tickets/WEB3_DOMAIN_VIEW_ALLOWLIST.md §3)" }} />
        </div>
        <Card className="gap-0 p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Verified vs funded · weekly · user_id</div>
          <ChartContainer config={{ verified: { label: "Verified", color: "#3373f6" }, funded: { label: "Funded", color: "#16c784" } }} className="mt-3 h-48 w-full">
            <LineChart data={trend} margin={{ left: 0, right: 8, top: 4 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} />
              <YAxis width={36} tickLine={false} axisLine={false} fontSize={11} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line dataKey="verified" stroke="var(--color-verified)" strokeWidth={2} dot={false} />
              <Line dataKey="funded" stroke="var(--color-funded)" strokeWidth={2} dot={false} />
            </LineChart>
          </ChartContainer>
        </Card>
      </div>
    </Section>
  );
}
```

- [ ] **Step 2: Replace the `ConditionsPanel` stub**

```tsx
const CONDITIONS = [
  { name: "Client-side allowlist + tier param on domain_view", status: "ticketed", unlocks: "Data quality + privacy (P1)", ref: "tickets/WEB3_DOMAIN_VIEW_ALLOWLIST.md §1" },
  { name: "anon_token on quest/wallet/banner events", status: "pending", unlocks: "L6 Retained QWA · true deduped wallet arm · L2 Exposed", ref: "tickets/WEB3_DOMAIN_VIEW_ALLOWLIST.md §3" },
  { name: "Extension-wallet detection event", status: "pending", unlocks: "Wallet arm covers MetaMask/Phantom etc. (definition part b2)", ref: "new browser event — match installed extension IDs" },
  { name: "subdomain param for own properties", status: "pending", unlocks: "L2 Exposed via points.herond.org", ref: "tickets/WEB3_DOMAIN_VIEW_ALLOWLIST.md §2" },
  { name: "web3_rpc_detected revival or deprecation", status: "broken", unlocks: "Allowlist-independent web3 signal", ref: "dead since 2026-06-11 · tickets/WEB3_DOMAIN_VIEW_ALLOWLIST.md" },
  { name: "Fix auto-firing deposit event", status: "broken", unlocks: "Trustworthy L4→L5 edge", ref: "click_portfolio_deposit_modal_receive_button · tickets §5" },
] as const;

const COND_STYLE: Record<string, string> = {
  ticketed: "bg-primary/10 text-primary", pending: "bg-amber-500/12 text-amber-600", broken: "bg-red-500/10 text-red-600",
};

function ConditionsPanel() {
  return (
    <Section title="Necessary & sufficient" hint="what product + instrumentation must ship for the NSM to be fully measurable and growable">
      <Card className="gap-0 overflow-hidden p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-[10.5px] uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-2.5 text-left font-semibold">Condition</th>
              <th className="px-4 py-2.5 text-left font-semibold">Status</th>
              <th className="px-4 py-2.5 text-left font-semibold">Unlocks</th>
            </tr>
          </thead>
          <tbody>
            {CONDITIONS.map((c) => (
              <tr key={c.name} className="border-b align-top last:border-0">
                <td className="px-4 py-2.5">
                  <div className="font-medium">{c.name}</div>
                  <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">{c.ref}</div>
                </td>
                <td className="px-4 py-2.5">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${COND_STYLE[c.status]}`}>{c.status}</span>
                </td>
                <td className="px-4 py-2.5 text-muted-foreground">{c.unlocks}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </Section>
  );
}
```

- [ ] **Step 3: Trim Browser Pulse (`overview-react/app/page.tsx`)**

Locate the Web3 sections. Find them with:
```bash
grep -n "Web3 audience\|Web3 Audience" overview-react/app/page.tsx | head
```
Replace the entire `<Section title="Web3 audience" ...>...</Section>` block (keep the North-star scorecard row untouched) with one compact cross-link card inside a slim section:

```tsx
      <Section title="Web3 audience" hint="moved — one number, one home">
        <Card className="flex flex-row items-center justify-between gap-4 p-5">
          <div>
            <div className="text-sm font-medium">Web3 Audience is now the company North Star.</div>
            <div className="mt-1 text-xs text-muted-foreground">Definition, funnel L1→L6, QWA and instrumentation status live on the North Star tab — a single deduped number instead of the old regex-based sum.</div>
          </div>
          <Link href="/north-star" className="flex-none rounded-md border border-primary/30 bg-primary/8 px-3 py-2 text-sm font-medium text-primary hover:bg-primary/15">Open North Star →</Link>
        </Card>
      </Section>
```
Add `import Link from "next/link";` if the file lacks it. Delete now-unused web3 imports/hooks flagged by typecheck (e.g. `useWeb3` if nothing else uses it).

- [ ] **Step 4: Typecheck + visual check**

```bash
cd overview-react && npm run typecheck
```
Expected: exit 0. Reload `/north-star`: QWA cards + 2-line chart render, Retained card shows pending, conditions table shows 6 rows with status pills. Open `/`: web3 section replaced by the cross-link card, rest of Browser Pulse intact.

- [ ] **Step 5: Commit**

```bash
git add overview-react/app/north-star/page.tsx overview-react/app/page.tsx
git commit -m "feat(north-star): QWA section + conditions panel; pulse links to north-star"
```

---

### Task 7: Production build + full-page QA

**Files:** none new — verification only.

- [ ] **Step 1: Production build**

```bash
cd overview-react && npm run build
```
Expected: build succeeds, `/north-star` listed in the route table.

- [ ] **Step 2: Browser QA pass**

With the dev preview running, verify and screenshot each: (1) `/north-star` full scroll — hero number matches `bq` headline result ±0 (same parquet), (2) spec cards expand/collapse, (3) funnel pending rows L2/L6, (4) union breakdown percentages sum to 100, (5) `/` cross-link card navigates, (6) nav active state on both tabs, (7) no console errors (`read_console_messages`).

- [ ] **Step 3: Final commit if QA produced fixes; otherwise no-op**

```bash
git status --short
```
Expected: clean (or commit stray fixes with `fix(north-star): QA follow-ups`).

---

## Self-Review (done at authoring time)

- **Spec coverage:** §1 decisions → Tasks 1–4 (union SQL, 30d+weekly, nav-first). §2 coordinate system → id_system column + card labels. §3 tree L0→L6 → rings (L0), funnel rows (L1–L6), feature chips, conditions panel. §4 pipeline → Tasks 1–3 (generator = marker-splice variant of the spec's "SQL fragment"; same single-source CSV intent). §5 page steps 0–5 → Hero/Rings/Funnel/Zoom/Qwa/Conditions. §7.1 risk → nav-first without route moves (noted in Task 4 Step 3), avoids clobbering unpushed prod code paths. §8 YAGNI respected — no tier-2 in NSM, no wiki rebuild, no new auth.
- **Deviation note:** spec's single `web3_ns_headline.sql` producing "30d + weekly trend" is split into `web3_ns_headline` + `web3_ns_weekly` (one grain per parquet table — matches every existing source's shape). Spec's "default page" softened to "first tab" this branch; literal `/` takeover deferred (spec §2c already allowed choosing the least-breaking option).
- **Placeholder scan:** none — all SQL/TS/TSX complete; the one intentional placeholder (`'binance.com'` between markers) is overwritten by the generator in the same task.
- **Type consistency:** `NsFunnelRow.users: number | null` ↔ SQL `NULL` for pending; `strftime` string dates match `week.slice(5)` usage; `SpecCard` props identical across Tasks 4–6 usages; `fmtNum`/`fmtCompact` imported once in the page file (Tasks 5–6 reuse Task 4's imports).
