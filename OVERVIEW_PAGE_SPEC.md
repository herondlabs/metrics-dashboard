# Overview / "Pulse" — New Tab Spec (build-ready)

> Draft v2 · 2026-06-29. Written first, build later. A **4th tab** (`/overview`) beside
> Browser / Wallet / Herond Point: one weekly-cadence page that answers *"are real users
> growing, and where do we fix things?"* across all products — top-down (total → breakdown).
> Companion: [METRICS_ROADMAP.md](METRICS_ROADMAP.md), [HP_DATA_ISSUES.md](HP_DATA_ISSUES.md).

## Decisions locked
- **Stack:** stays in **Evidence (Svelte + ECharts)**, styled with the Herond shadcn tokens
  already applied to internal pages. (shadcn `chart.tsx` = React/Recharts → can't run inside
  Evidence; we match it visually, not literally. A real React/Recharts surface would mean
  migrating the dashboard to Next.js — out of scope.)
- **Cadence:** default **WoW (week)**; a top filter switches **Week / Month / All-time**.
- **Insights:** **rule-based / templated** (deterministic, no backend). LLM narrative deferred.
- **Structure:** Filter bar → Key Headlines → Insights (Totals) → Trends → Graphs → Analysis.

---

## 1. Why this tab

The three existing tabs are deep, single-product, mostly monthly/lifetime. There is no internal
page that (a) shows the **combined** real-user trend first, (b) lets you drill total → platform →
OS to localize a problem, and (c) runs on a **weekly** beat. This tab is that page, and it
operationalizes the north-stars from METRICS_ROADMAP §2 (WHU is buildable now).

**Core principle (the user's model):** *Total first — is the real user base moving? — then
break down by platform → OS to know where to fix.* Applied to every metric group, not just MAU.

```
        ① TOTAL real users (WAU)          ← glance first: up or down WoW?
       ╱            ╲
   Mobile          Desktop                ← which engine moved?
   ╱   ╲           ╱    ╲
Android iOS    Windows macOS              ← where to fix?
```

---

## 2. Architecture & component mapping (Evidence ← shadcn intent)

| Page part | shadcn intent (React) | **Build with (Evidence)** |
|---|---|---|
| Period filter | `ToggleGroup` | **`<ButtonGroup name=grain>`** → `inputs.grain` (week/month/all) |
| KPI headline | `Card`+`Badge`+number | **`<BigValue>`** (sparkline + comparison delta) |
| Trend (time series) | `Chart` Area/Line | **`<LineChart>` / `<AreaChart>`** |
| Geo / ranking | `Chart` Bar (horizontal) | **`<BarChart swapXY=true>`** |
| Funnel | (no native) | **horizontal `<BarChart>`** (same as wallet page) |
| Chain / share mix | `Chart` Pie/Donut | **`<ECharts>`** donut config |
| Insight callout | `Alert`+`Badge` | **HTML block + design tokens + `{#if}`** conditional |
| Loading | `Skeleton` | Evidence built-in loading states |

Charts keep the multi-hue aurora palette; cards/font/radius use the shadcn theme already in
`+layout.svelte`. Add `{ href: '/overview', label: 'Overview' }` **first** in the nav array.

### The Week / Month / All-time filter
A `<ButtonGroup>` at the very top sets `inputs.grain` (default `week`). Every query buckets by it:

```sql
-- period grain drives both the x-axis and the delta window
DATE_TRUNC('${inputs.grain.value}', date)        -- week | month
-- all-time: skip grouping → cumulative totals / since-launch figures
```

- **Week (default):** all deltas are **WoW**; trends are weekly points.
- **Month:** deltas **MoM**; monthly points (reuse existing monthly sources).
- **All-time = last 12 months:** monthly points over a trailing 12-month window (bounded, avoids
  unbounded BQ scans); totals are cumulative-within-window. No short-period delta badge.

New SQL needed: **weekly rollups** for the metrics that only exist monthly today (most of them).
`*_scorecards_wow` already carries WAU + `wau_prev_week`, so **Total WAU WoW is buildable now**.

---

## 3. Page anatomy (top-down, weekly)

### Filter bar
`[ Week ] [ Month ] [ All-time ]` — default Week. Drives all sections below.

### Section A — Key Headlines (6 `<BigValue>`, total-first)
Pulse numbers, each: big total + WoW delta + sparkline + drill note. Current (28 Jun build):

| # | Headline (TOTAL) | Now | Delta | Drill → | Status |
|---|---|---|---|---|---|
| 1 | **Total WAU** (desktop+mobile) | 40,214 | ▼1.6% WoW | Mobile 37.2K / Desktop 3.0K → OS | ✅ `*_scorecards_wow` |
| 2 | **Total DAU** | 17,019 | WoW | Mobile 16.2K / Desktop 790 | ✅ |
| 3 | **Stickiness** DAU/WAU | 0.42 | WoW | Mobile 0.44 / Desktop 0.26 | ✅ |
| 4 | **New users / period** | — | WoW | Mobile vs Desktop → store | 🔧 weekly rollup |
| 5 | **WHU** (≥3 active days/wk) | *needs build* | WoW | by platform | 🔧 new SQL (no new events) |
| 6 | **Crash-free %** | 98–99% | trend | Android/iOS/version | ✅ mobile · ⚠️ desktop pending |

> ⚠️ **Use WAU as the pulse, not Total MAU.** Total MAU (139,691, "▼80% MoM") is **distorted**
> by the April-2026 desktop bot spike (~615K). For a clean real-user trend: **Total WAU WoW**
> + **Mobile MAU MoM** (85.7K, ▼4%). Headline #1 is WAU for this reason.

### Section B — Insights (Totals) — *rule-based, see §4*
Lifetime totals strip (downloads, organic wallets, $3.59M swap volume, 12.3K HP earn actions,
markets) + **3 auto-insight callouts** generated from the data (biggest mover, threshold alerts).

### Section C — Trends (direction of travel)
Small-multiples at the selected grain, each with a ▲/▼ direction badge:
**WAU** (mobile+desktop) · **New users** · **Wallet activity** (volume+new) · **HP active earners**.

### Section D — Graphs (hero visualizations)
**Geo reach** (bars) · **Wallet creation funnel** (38% leak) · **Chain mix** (98.5% BSC) ·
**Retention curve** (Windows 9%→27%).

### Section E — Analysis (the "so what")
Fix-first / Invest-in / Protect columns + a "What we can't answer yet" block (Shield/VPN/ads/
desktop-crash/true-HP-earners) tied to ROADMAP §0 gaps.

### Footer — Methodology & data quality
April-2026 anomaly · wallet Jan–Apr volume gap · HP identity caveats (HP_DATA_ISSUES) ·
organic-only filter · data as-of + refresh.

---

## 4. Auto-insights — rule-based (Mức 1)

Deterministic text generated from the numbers in-page (SQL + templating + `{#if}`). No LLM.

| Rule | Logic | Example output |
|---|---|---|
| **Direction + magnitude** | sign & size of WoW/MoM delta → arrow + color + phrase | "Total WAU ▼1.6% WoW" |
| **Biggest mover** | `ORDER BY abs(delta)` across platforms/OS | "kéo xuống chủ yếu bởi Android (−2.1%)" |
| **Threshold alert** | metric vs target (crash-free <99%, swap-success drop, retention up) | "🔴 Swap success 68.5% — dưới ngưỡng 80%" |
| **Anomaly guard** | flag/skip April-2026 + Jan–Apr wallet gap automatically | "(April excluded — tracking anomaly)" |
| **Streak/trend** | N consecutive periods same direction | "MAU giảm 4 tháng liên tiếp" |

Rendered as shadcn-style `Alert`/`Badge` callouts (HTML + tokens). Covers ~80% of the value;
LLM narrative (build-time Claude script → `insights.json`) can be added later if prose is wanted.

---

## 5. Build phases & sources

| Phase | Scope | Needs |
|---|---|---|
| **P0 — ship now** | Filter bar, Headlines #1–3 & #6, Insights, Trends, Graphs, Analysis, footer, rule-based insights | weekly rollup SQL for a few metrics; everything else reuses existing sources |
| **P1 — north-star** | Headlines #4 new-users-weekly, #5 WHU | 2–3 new SQL (no new events) |
| **P2 — monetization** | WMA / ARPDAU / ad coverage | needs ad+earn events (ROADMAP §4.3–4.4) |
| **P3 — trust** | exact HP earners, desktop crash card | instrumentation fixes (HP_DATA_ISSUES, ROADMAP §4.1) |

**New SQL to write (P0/P1):** `overview_wau_weekly.sql` (total + by platform, WoW), weekly
new-users rollup, `product_nsm_whu.sql`. Page: `pages/overview.md`.

---

## 6. Decisions (locked 2026-06-29)
1. **Default landing — Overview is `/`.** The new page becomes the internal landing; the current
   Browser page moves to `/browser`. Nav order: Overview · Browser · Wallet · Herond Point.
   (Build at `/overview` first, verify, then promote to `/` as the final step — lower risk.)
2. **WHU → P1.** Ship P0 from existing data first; add WHU (and weekly new-users) right after.
3. **All-time = last 12 months.** A trailing 12-month window (monthly points), not since-launch.
