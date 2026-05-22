---
title: Herond — Metrics Snapshot
sidebar_position: 2
max_width: 1100
hide_title: false
hide_topnav: true
---

<!--
  Source: VC Dashboard v1 — investor-facing snapshot
  Purpose: Single-page narrative scroll, 12 KPIs (Browser × 5, Wallet × 7).
  TODO @dev:
    - Wallet metrics W1/W2/W5 ("Coming soon"): chờ event tracking implementation.
    - Wallet metrics W3/W4/W6/W7 ("🔗 Pending"): chờ Tín point BQ table cho swap_events / dApp / chain breakdown.
    - Mobile downloads: chờ data từ Play Console / App Store Connect.
    - Auth gate: configure ngoài code (Cloudflare Access path /vc/* — Option C, PLAN §2).
  See docs/analysis/vc_dashboard_v1/PLAN.md for full spec.
-->

<style>
  /* Section heading — reuse pattern from pages/index.md */
  :global(.section-heading) {
    font-size: 1.5rem;
    font-weight: 700;
    color: hsl(var(--twc-base-heading));
    border-left: 4px solid hsl(var(--twc-primary));
    padding-left: 0.75rem;
    margin-top: 2.5rem;
    margin-bottom: 1rem;
    letter-spacing: -0.01em;
  }
  :global(.subsection-heading) {
    font-size: 0.75rem;
    font-weight: 600;
    color: hsl(var(--twc-base-content-muted));
    text-transform: uppercase;
    letter-spacing: 0.08em;
    margin-top: 1.25rem;
    margin-bottom: 0.5rem;
  }
  :global(.chart-caption) {
    font-size: 0.75rem;
    color: hsl(var(--twc-base-content-muted));
    margin: 0.25rem 0 1.5rem 0;
    line-height: 1.5;
  }

  /* Subhead — "Data as of X | Refreshed daily" */
  :global(.vc-subhead) {
    color: hsl(var(--twc-base-content-muted));
    font-size: 0.875rem;
    margin: -0.5rem 0 1.5rem 0;
  }
  :global(.vc-subhead .sep) {
    margin: 0 0.5rem;
    opacity: 0.5;
  }

  /* Hover-info icon + tooltip — reuse pattern từ pages/index.md */
  :global(.info-icon) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.125rem;
    height: 1.125rem;
    margin-left: 0.5rem;
    border-radius: 9999px;
    background: hsl(var(--twc-base-300));
    color: hsl(var(--twc-base-content));
    font-size: 0.7rem;
    font-weight: 700;
    vertical-align: middle;
    cursor: help;
    text-transform: none;
    letter-spacing: 0;
  }
  :global(.info-tooltip) {
    visibility: hidden;
    position: absolute;
    left: 1.5rem;
    top: 1.4rem;
    z-index: 50;
    width: 22rem;
    background: hsl(var(--twc-base-100));
    border: 1px solid hsl(var(--twc-base-300));
    border-radius: 0.5rem;
    box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.06);
    padding: 0.875rem 1rem;
    font-size: 0.8125rem;
    font-weight: 400;
    color: hsl(var(--twc-base-content));
    line-height: 1.5;
    text-transform: none;
    letter-spacing: 0;
    text-align: left;
  }
  :global(.info-wrap:hover .info-tooltip) {
    visibility: visible;
  }

  /* Custom BigValue-style card (for cards with info icon / subtitle / accent bar) */
  :global(.vc-bigvalue) {
    background: hsl(var(--twc-base-100));
    border: 1px solid hsl(var(--twc-base-300));
    border-top: 3px solid hsl(var(--twc-primary));
    border-radius: 0.625rem;
    padding: 1.1rem 1.25rem;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
    transition: box-shadow 0.2s, border-color 0.2s;
    min-height: 4.75rem;
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }
  :global(.vc-bigvalue:hover) {
    box-shadow: 0 4px 10px rgba(15, 23, 42, 0.06);
  }
  :global(.vc-bigvalue-title) {
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: hsl(var(--twc-base-content-muted));
    font-weight: 600;
    line-height: 1.2;
    margin: 0;
  }
  :global(.vc-bigvalue-value) {
    font-size: 1.75rem;
    font-weight: 700;
    line-height: 1.05;
    color: hsl(var(--twc-base-heading));
    letter-spacing: -0.02em;
    margin-top: 0.25rem;
  }
  :global(.vc-bigvalue-sub) {
    font-size: 0.7rem;
    color: hsl(var(--twc-base-content-muted));
    margin: 0.35rem 0 0 0;
    line-height: 1.35;
  }
  /* Accent variants — match reference index(2).html palette */
  :global(.vc-bigvalue.accent-purple) { border-top-color: #5B4CF5; }
  :global(.vc-bigvalue.accent-teal)   { border-top-color: #0EC7B4; }
  :global(.vc-bigvalue.accent-orange) { border-top-color: #F97316; }

  /* Inline badge (organic-only tag) */
  :global(.badge) {
    display: inline-block;
    padding: 0.15rem 0.55rem;
    border-radius: 999px;
    font-size: 0.7rem;
    font-weight: 600;
    vertical-align: middle;
  }
  :global(.badge-green) {
    background: #F0FDF4;
    color: #16A34A;
  }

  /* Placeholder card — Coming soon / Pending data */
  :global(.card-placeholder) {
    padding: 1.25rem 1.25rem;
    border: 1px solid hsl(var(--twc-base-300));
    border-radius: 0.5rem;
    background: hsl(var(--twc-base-100));
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    min-height: 110px;
  }
  :global(.card-placeholder .label) {
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: hsl(var(--twc-base-content));
  }
  :global(.card-placeholder .value) {
    font-size: 1.5rem;
    font-weight: 700;
    color: hsl(var(--twc-base-content-muted));
    letter-spacing: -0.01em;
  }
  :global(.card-placeholder .hint) {
    font-size: 0.7rem;
    color: hsl(var(--twc-base-content-muted));
    opacity: 0.85;
  }

  /* Footer */
  :global(.vc-footer) {
    margin-top: 3rem;
    padding-top: 1rem;
    border-top: 1px solid hsl(var(--twc-base-300));
    font-size: 0.75rem;
    color: hsl(var(--twc-base-content-muted));
    text-align: center;
    line-height: 1.7;
  }
</style>

```_vc_browser_kpis
WITH m AS (SELECT * FROM herond_apac.mobile_scorecards_wow),
     d AS (SELECT * FROM herond_us.desktop_scorecards_wow)
SELECT
  m.dau + d.dau AS dau_total,
  m.mau + d.mau AS mau_total,
  -- MAU MoM growth: tháng trước so với tháng trước nữa (calendar months)
  (m.mau + d.mau - (m.mau_prev_month + d.mau_prev_month)) * 1.0
    / NULLIF(m.mau_prev_month + d.mau_prev_month, 0) AS mau_mom,
  CASE
    WHEN m.data_as_of > d.data_as_of THEN m.data_as_of
    ELSE d.data_as_of
  END AS data_as_of
FROM m, d
```

```_vc_downloads_cumulative
-- Lifetime adoption curve: running sum of daily downloads.
-- Window ~200 ngày (limit của source `desktop_downloads_daily`).
SELECT
  date,
  SUM(downloads) OVER (ORDER BY date) AS cumulative_downloads
FROM herond_us.desktop_downloads_daily
ORDER BY date
```

```_vc_mau_monthly
-- Combined MAU per month (mobile + desktop). Long format cho stacked BarChart.
SELECT month, 'Mobile' AS platform, SUM(mau) AS mau
FROM herond_apac.mobile_mau_monthly
GROUP BY 1
UNION ALL
SELECT month, 'Desktop' AS platform, SUM(mau) AS mau
FROM herond_us.desktop_mau_monthly
GROUP BY 1
ORDER BY month, platform
```

```_vc_dau_trend
-- DAU daily (mobile + desktop sum) với 7-day moving average để smooth noise.
-- Outer join giúp căn date trên cả 2 nguồn (mobile có ~152d, desktop ~192d).
WITH d AS (
  SELECT date, (dau_windows + dau_macos) AS desktop_dau
  FROM herond_us.desktop_daily_metrics
),
m AS (
  SELECT date, (dau_android + dau_ios) AS mobile_dau
  FROM herond_apac.mobile_daily_metrics
),
joined AS (
  SELECT
    COALESCE(d.date, m.date) AS date,
    COALESCE(d.desktop_dau, 0) + COALESCE(m.mobile_dau, 0) AS total_dau
  FROM d
  FULL OUTER JOIN m ON d.date = m.date
)
SELECT
  date,
  total_dau,
  AVG(total_dau) OVER (ORDER BY date ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS dau_7d_avg
FROM joined
ORDER BY date
```

```_vc_wallet_lifetime
-- Wallet lifetime KPIs for top-row scorecards.
-- wallets_lifetime + swap_volume_usd pull from the VC variants
-- (`wallet_new_monthly_vc`, `wallet_volume_monthly_vc`) which include
-- the manually-imputed Dec 2025–Apr 2026 counts.
-- success_rate is transaction-level (separate metric), kept as a sub-line.
SELECT
  (SELECT MAX(wallets_cumul)      FROM herond_us.wallet_new_monthly_vc)    AS wallets_lifetime,
  (SELECT MAX(signing_cumul)      FROM herond_us.wallet_signing_monthly)   AS signing_lifetime,
  (SELECT MAX(volume_total_cumul) FROM herond_us.wallet_volume_monthly_vc) AS swap_volume_usd,
  success_rate,
  as_of_date
FROM herond_us.wallet_swap_volume_total
```

```_vc_wallet_swap_volume
-- Monthly USD volume: Uniswap Campaign + swap_volume events + imputed gap,
-- with a running cumulative for the overlay line.
SELECT month_start, volume_total_usd, volume_total_cumul
FROM herond_us.wallet_volume_monthly_vc
ORDER BY month_start
```

```_vc_wallet_signing
SELECT month_start, signing_monthly, signing_cumul
FROM herond_us.wallet_signing_monthly
ORDER BY month_start
```

```_vc_wallet_new
SELECT month_start, new_wallets, wallets_cumul
FROM herond_us.wallet_new_monthly_vc
ORDER BY month_start
```

```_vc_wallet_chain
SELECT month_start, UPPER(chain) AS chain, active_users
FROM herond_us.wallet_chain_monthly
ORDER BY month_start, chain
```

<p class="vc-subhead">
  Data as of <strong><Value data={_vc_browser_kpis} column=data_as_of/></strong>
  <span class="sep">|</span> Refreshed daily
</p>

<h2 class="section-heading">Browser</h2>

<Grid cols=2>
  <BigValue data={_vc_browser_kpis} value=dau_total title="DAU" fmt=num0/>
  <BigValue data={_vc_browser_kpis} value=mau_total comparison=mau_mom comparisonFmt=pct1 comparisonTitle="MoM" title="MAU (previous month)" fmt=num0/>
</Grid>

<h2 class="section-heading">Growth trajectory</h2>

<h3 class="subsection-heading">
  Total downloads — cumulative (Desktop)
  <span class="info-wrap relative inline-block">
    <span class="info-icon">i</span>
    <span class="info-tooltip">
      We redesigned the Herond homepage in <strong>November 2025</strong>, which changed how users discover the download CTA. The figure here reflects the click-download events captured under the new funnel — earlier downloads through the legacy homepage are not included.
    </span>
  </span>
</h3>

<AreaChart data={_vc_downloads_cumulative} x=date y=cumulative_downloads yFmt=num0 yAxisTitle="Cumulative downloads" chartAreaHeight=240/>

<h3 class="subsection-heading">MAU — monthly trend</h3>

<BarChart data={_vc_mau_monthly} x=month y=mau series=platform type=stacked yFmt=num0 yAxisTitle="MAU" chartAreaHeight=240/>

<h3 class="subsection-heading">DAU — daily (7-day moving average)</h3>

<LineChart data={_vc_dau_trend} x=date y=dau_7d_avg yFmt=num0 yAxisTitle="DAU" chartAreaHeight=240/>

<h2 class="section-heading">Wallet</h2>

<p class="vc-subhead">
  BigQuery <code>analytics.events</code> · since 2025-11-01 · monthly buckets, organic-only
</p>

<Grid cols=4>
  <div class="vc-bigvalue accent-purple">
    <p class="vc-bigvalue-title">Wallets Activated (lifetime)</p>
    <div class="vc-bigvalue-value">
      <Value data={_vc_wallet_lifetime} column=wallets_lifetime fmt=num0/>
    </div>
  </div>
  <div class="vc-bigvalue accent-teal">
    <p class="vc-bigvalue-title">Signing Events (lifetime)</p>
    <div class="vc-bigvalue-value">
      <Value data={_vc_wallet_lifetime} column=signing_lifetime fmt=num0/>
    </div>
    <p class="vc-bigvalue-sub">Send + Swap confirms + Approvals</p>
  </div>
  <div class="vc-bigvalue accent-orange">
    <p class="vc-bigvalue-title">Swap volume (lifetime, USD)</p>
    <div class="vc-bigvalue-value">
      <Value data={_vc_wallet_lifetime} column=swap_volume_usd fmt=usd0/>
    </div>
    <p class="vc-bigvalue-sub">
      <Value data={_vc_wallet_lifetime} column=success_rate fmt=pct1/> success rate
    </p>
  </div>
  <div class="card-placeholder">
    <span class="label">Peak WAU</span>
    <span class="value">— Pending</span>
    <span class="hint">Connect-dApp session events not yet tracked</span>
  </div>
</Grid>

<h3 class="subsection-heading">Active Signing Events / month</h3>

<BarChart data={_vc_wallet_signing} x=month_start y=signing_monthly yFmt=num0 yAxisTitle="Events / month" chartAreaHeight=240>
  <Line y=signing_cumul/>
</BarChart>

<h3 class="subsection-heading">New Wallets created / month</h3>

<BarChart data={_vc_wallet_new} x=month_start y=new_wallets yFmt=num0 yAxisTitle="New wallets / month" chartAreaHeight=240>
  <Line y=wallets_cumul/>
</BarChart>

<h3 class="subsection-heading">Swap volume / month (USD)</h3>

<BarChart data={_vc_wallet_swap_volume} x=month_start y=volume_total_usd yFmt=usd0 yAxisTitle="USD / month" chartAreaHeight=240>
  <Line y=volume_total_cumul/>
</BarChart>

<h3 class="subsection-heading">Multi-chain activity (EVM vs Solana)</h3>

<LineChart data={_vc_wallet_chain} x=month_start y=active_users series=chain yFmt=num0 yAxisTitle="Active users / month" chartAreaHeight=240/>

<h3 class="subsection-heading">Still pending — wallet metrics</h3>

<Grid cols=3>
  <div class="card-placeholder">
    <span class="label">WAU — Connected Sessions</span>
    <span class="value">⏳ Coming soon</span>
    <span class="hint">Connect-dApp handshake events not yet logged to <code>analytics.events</code></span>
  </div>
  <div class="card-placeholder">
    <span class="label">First Transaction Rate</span>
    <span class="value">⏳ Coming soon</span>
    <span class="hint">New metric — needs first-tx event spec</span>
  </div>
  <div class="card-placeholder">
    <span class="label">dApp Connection Breadth</span>
    <span class="value">🔗 Pending data</span>
    <span class="hint">Avg distinct dApps per active user — depends on Connected Sessions</span>
  </div>
</Grid>

<div class="vc-footer">
  Source: BigQuery — analytics, analytics_511186310 datasets<br>
  Refresh: daily 06:00 UTC+7 via Vercel build<br>
  <strong>Confidential — for investor review only</strong>
</div>
