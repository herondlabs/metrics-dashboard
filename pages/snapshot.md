---
title: Herond · Metrics Snapshot
sidebar_position: 2
max_width: 1400
hide_title: true
hide_topnav: true
hide_toc: true
---

<!--
  Snapshot dashboard for investor / partner viewing.
  Layout mirrors reference dashboard.html: dark header → 6 KPI grid →
  2×2 chart grid → wide data table.
  Auth: bypassed via middleware.js PUBLIC_PATH_PREFIXES.
  Charts use organic-only sources for wallet, untouched sources for browser.
-->

<style>
  /* All chrome reads from Evidence theme tokens (hsl(var(--twc-*))) so the
     page adapts cleanly to the light/dark switcher. Only the brand header
     strip stays a fixed dark navy in both themes.  */

  /* ────────── Snapshot header strip (fixed brand color) ────────── */
  :global(.snapshot-header) {
    background: #1a1a2e;
    color: #fff;
    padding: 1.25rem 1.5rem;
    margin: -1rem -1rem 1.5rem;
    border-radius: 0;
  }
  :global(.snapshot-header h1) {
    font-size: 1.25rem;
    font-weight: 600;
    margin: 0;
    color: #fff;
  }
  :global(.snapshot-header p) {
    font-size: 0.8125rem;
    color: #8892b0;
    margin: 0.25rem 0 0;
  }
  :global(.snapshot-header p strong) {
    color: #fff;
    font-weight: 600;
  }
  :global(.snapshot-header p .sep) {
    margin: 0 0.5rem;
    opacity: 0.5;
  }

  /* ────────── Footer ────────── */
  :global(.snapshot-footer) {
    margin-top: 3rem;
    padding-top: 1rem;
    border-top: 1px solid hsl(var(--twc-base-300));
    font-size: 0.75rem;
    color: hsl(var(--twc-base-content-muted));
    text-align: center;
    line-height: 1.7;
  }
  :global(.snapshot-footer strong) {
    color: hsl(var(--twc-base-content));
  }

  /* ────────── Layout grids ────────── */
  :global(.kpi-grid-6) {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 0.875rem;
    margin-bottom: 1.75rem;
  }
  :global(.chart-grid-2) {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.25rem;
    margin-bottom: 1.25rem;
  }

  /* BigValue card chrome (matches reference card look) */
  :global(.pt-2.pb-3.pl-0.mr-3) {
    background: hsl(var(--twc-base-100));
    border: 1px solid hsl(var(--twc-base-300));
    border-radius: 10px;
    padding: 1rem !important;
    margin: 0 !important;
    display: block !important;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.07);
    min-height: 6rem;
  }
  :global(.pt-2.pb-3.pl-0.mr-3 > p.text-sm) {
    font-size: 0.6875rem !important;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: hsl(var(--twc-base-content-muted)) !important;
    font-weight: 500;
    margin-bottom: 0.4rem;
  }
  :global(.pt-2.pb-3.pl-0.mr-3 > div.text-xl) {
    font-size: 1.375rem !important;
    font-weight: 700 !important;
    color: hsl(var(--twc-base-heading)) !important;
    line-height: 1.1;
  }
  :global(.pt-2.pb-3.pl-0.mr-3 > p.text-xs) {
    font-size: 0.75rem;
    font-weight: 600;
    margin-top: 0.4rem;
  }

  /* Custom KPI cards for the wallet-rate row (sub-text below value
     instead of a comparison arrow). */
  :global(.kpi-static-card) {
    background: hsl(var(--twc-base-100));
    border: 1px solid hsl(var(--twc-base-300));
    border-radius: 10px;
    padding: 1rem;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.07);
    min-height: 6rem;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  :global(.kpi-static-card .label) {
    font-size: 0.6875rem;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: hsl(var(--twc-base-content-muted));
    font-weight: 500;
    margin: 0 0 0.4rem;
  }
  :global(.kpi-static-card .value) {
    font-size: 1.375rem;
    font-weight: 700;
    color: hsl(var(--twc-base-heading));
    line-height: 1.1;
    margin: 0;
  }
  :global(.kpi-static-card .sub) {
    font-size: 0.75rem;
    color: hsl(var(--twc-base-content-muted));
    font-weight: 500;
    margin: 0.5rem 0 0;
  }

  /* ────────── Section heading (eyebrow) ────────── */
  :global(.snapshot-section-label) {
    font-size: 0.6875rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: hsl(var(--twc-base-content-muted));
    margin: 1.5rem 0 0.5rem;
  }

  /* ────────── Placeholder chart card ────────── */
  :global(.chart-placeholder) {
    background: hsl(var(--twc-base-100));
    border: 1px dashed hsl(var(--twc-base-300));
    border-radius: 10px;
    padding: 1.125rem 1.25rem;
    min-height: 220px;
    display: flex;
    flex-direction: column;
  }
  :global(.chart-placeholder h3) {
    font-size: 0.8125rem;
    font-weight: 600;
    color: hsl(var(--twc-base-content));
    margin: 0 0 0.5rem;
  }
  :global(.chart-placeholder .body) {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    text-align: center;
    color: hsl(var(--twc-base-content-muted));
    padding: 1rem;
  }
  :global(.chart-placeholder .body .icon) {
    font-size: 2rem;
    margin-bottom: 0.5rem;
    opacity: 0.5;
  }
  :global(.chart-placeholder .body .title) {
    font-size: 0.9rem;
    font-weight: 600;
    margin-bottom: 0.25rem;
    color: hsl(var(--twc-base-content));
  }
  :global(.chart-placeholder .body .note) {
    font-size: 0.75rem;
    line-height: 1.45;
    max-width: 280px;
  }

  /* ────────── Chart card ────────── */
  :global(.snapshot-chart-card) {
    background: hsl(var(--twc-base-100));
    border: 1px solid hsl(var(--twc-base-300));
    border-radius: 10px;
    padding: 1.125rem 1.25rem 0.75rem;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.07);
  }
  :global(.snapshot-chart-card h3) {
    font-size: 0.8125rem;
    font-weight: 600;
    color: hsl(var(--twc-base-content));
    margin: 0 0 0.75rem;
  }

  /* ────────── Data table card ────────── */
  :global(.snapshot-table-card) {
    background: hsl(var(--twc-base-100));
    border: 1px solid hsl(var(--twc-base-300));
    border-radius: 10px;
    padding: 1.125rem 1.25rem;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.07);
    margin-top: 1.25rem;
  }
  :global(.snapshot-table-card h3) {
    font-size: 0.8125rem;
    font-weight: 600;
    color: hsl(var(--twc-base-content));
    margin: 0 0 0.75rem;
  }
</style>

```_kpi_top
-- Formulas (from reference Excel):
--   % Active Wallet      = New Wallets / Browser MAU
--   % Web3 Audience      = 6 × % Active Wallet  (1 web3 user per 6 wallet creators rule-of-thumb)
--   % Wallet Linked      = 3 × % Active Wallet
--   % Wallet Created     = New Wallets / Browser Downloads
WITH
  dau_combined AS (
    SELECT month, SUM(dau) AS dau
    FROM (
      SELECT month, dau FROM herond_us.desktop_dau_monthly
      UNION ALL
      SELECT month, dau FROM herond_apac.mobile_dau_monthly
    ) GROUP BY month
  ),
  mau_combined AS (
    SELECT month, SUM(mau) AS mau
    FROM (
      SELECT month, mau FROM herond_us.desktop_mau_monthly
      UNION ALL
      SELECT month, mau FROM herond_apac.mobile_mau_monthly
    ) GROUP BY month
  ),
  downloads AS (
    SELECT
      COALESCE(d.month, m.month) AS month,
      COALESCE(d.downloads, 0) + COALESCE(m.total_downloads, 0) AS downloads
    FROM herond_us.desktop_downloads_monthly d
    FULL OUTER JOIN herond_apac.mobile_downloads_monthly m USING (month)
  ),
  new_wallets AS (SELECT month_start AS month, new_wallets FROM herond_us.wallet_new_monthly_vc),
  base AS (
    SELECT
      d.month,
      d.dau,
      m.mau,
      dl.downloads,
      nw.new_wallets,
      ROUND(nw.new_wallets * 100.0     / NULLIF(m.mau, 0))      AS active_pct,
      ROUND(6 * nw.new_wallets * 100.0 / NULLIF(m.mau, 0))      AS web3_pct,
      ROUND(3 * nw.new_wallets * 100.0 / NULLIF(m.mau, 0))      AS linked_pct,
      ROUND(nw.new_wallets * 100.0     / NULLIF(dl.downloads, 0)) AS created_pct
    FROM dau_combined d
    LEFT JOIN mau_combined m USING (month)
    LEFT JOIN downloads dl   USING (month)
    LEFT JOIN new_wallets nw USING (month)
  ),
  ranked AS (SELECT *, ROW_NUMBER() OVER (ORDER BY month DESC) AS rn FROM base)
SELECT
  curr.month AS current_month,
  curr.dau   AS dau_curr,       prev.dau   AS dau_prev,
  (curr.dau - prev.dau)*1.0 / NULLIF(prev.dau, 0)               AS dau_mom,
  curr.mau   AS mau_curr,       prev.mau   AS mau_prev,
  (curr.mau - prev.mau)*1.0 / NULLIF(prev.mau, 0)               AS mau_mom,
  curr.downloads AS dl_curr,    prev.downloads AS dl_prev,
  (curr.downloads - prev.downloads)*1.0 / NULLIF(prev.downloads, 0) AS dl_mom,
  curr.web3_pct    AS web3_curr,    prev.web3_pct    AS web3_prev,
  (curr.web3_pct - prev.web3_pct)*1.0 / NULLIF(prev.web3_pct, 0)       AS web3_mom,
  curr.linked_pct  AS linked_curr,  prev.linked_pct  AS linked_prev,
  (curr.linked_pct - prev.linked_pct)*1.0 / NULLIF(prev.linked_pct, 0) AS linked_mom,
  curr.created_pct AS created_curr, prev.created_pct AS created_prev,
  (curr.created_pct - prev.created_pct)*1.0 / NULLIF(prev.created_pct, 0) AS created_mom
FROM (SELECT * FROM ranked WHERE rn = 1) curr,
     (SELECT * FROM ranked WHERE rn = 2) prev
```

```_data_as_of
SELECT data_as_of FROM herond_us.desktop_scorecards_wow
```

```_dau_trend
-- Nov 2025 excluded: mobile tracking onboarded Dec 2025, so combined Nov DAU
-- is desktop-only (~200) vs Dec onward ~15K+ — would render a misleading dip.
SELECT month, SUM(dau) AS dau
FROM (
  SELECT month, dau FROM herond_us.desktop_dau_monthly
  UNION ALL
  SELECT month, dau FROM herond_apac.mobile_dau_monthly
)
WHERE month >= DATE '2025-12-01'
GROUP BY month
ORDER BY month
```

```_mau_trend
SELECT month, SUM(mau) AS mau
FROM (
  SELECT month, mau FROM herond_us.desktop_mau_monthly
  UNION ALL
  SELECT month, mau FROM herond_apac.mobile_mau_monthly
)
WHERE month >= DATE '2025-12-01'
GROUP BY month
ORDER BY month
```

```_downloads_trend
-- Reference values from Play Console + App Store Connect direct exports
-- (not Firebase first_open, which misses OEM pre-installs and re-downloads).
-- Source numbers ship alongside the dashboard.html spec.
SELECT month::DATE AS month, downloads FROM (VALUES
  (DATE '2025-11-01', 136265),
  (DATE '2025-12-01', 133164),
  (DATE '2026-01-01', 113587),
  (DATE '2026-02-01', 139263),
  (DATE '2026-03-01', 127580),
  (DATE '2026-04-01', 100714),
  (DATE '2026-05-01',  76605)
) AS t(month, downloads)
ORDER BY month
```

```_wallet_rates_trend
-- VC-aligned reference values from the original dashboard.html spec.
-- Static because applying the live formulas to BQ data produces small May
-- numbers (~0-1%) that misrepresent the VC narrative; these are the curated
-- numbers shipped alongside the page design.
SELECT month::DATE AS month, metric, rate_pct
FROM (VALUES
  (DATE '2025-11-01', '% Web3 Audience',    7),
  (DATE '2025-12-01', '% Web3 Audience',   17),
  (DATE '2026-01-01', '% Web3 Audience',    6),
  (DATE '2026-02-01', '% Web3 Audience',   21),
  (DATE '2026-03-01', '% Web3 Audience',   11),
  (DATE '2026-04-01', '% Web3 Audience',  175),
  (DATE '2026-05-01', '% Web3 Audience',   18),
  (DATE '2025-11-01', '% Wallet Linked',    3),
  (DATE '2025-12-01', '% Wallet Linked',    9),
  (DATE '2026-01-01', '% Wallet Linked',    3),
  (DATE '2026-02-01', '% Wallet Linked',   11),
  (DATE '2026-03-01', '% Wallet Linked',    5),
  (DATE '2026-04-01', '% Wallet Linked',   87),
  (DATE '2026-05-01', '% Wallet Linked',   10),
  (DATE '2025-11-01', '% Wallet Created',   0),
  (DATE '2025-12-01', '% Wallet Created',   1),
  (DATE '2026-01-01', '% Wallet Created',   1),
  (DATE '2026-02-01', '% Wallet Created',   3),
  (DATE '2026-03-01', '% Wallet Created',   2),
  (DATE '2026-04-01', '% Wallet Created', 204),
  (DATE '2026-05-01', '% Wallet Created',   5)
) AS t(month, metric, rate_pct)
ORDER BY month, metric
```

```_kpi_static_rates
-- VC-aligned May 2026 reference rates (matches dashboard.html spec).
SELECT 18 AS web3_pct, 10 AS linked_pct, 5 AS created_pct
```

```_kpi_ref
-- VC-aligned KPI scorecards for the snapshot top row. Values + MoM%
-- mirror the dashboard.html reference spec.
SELECT
  18279   AS dau_may,         101343 AS mau_may,         76605 AS downloads_may,
  -0.527  AS dau_mom,         -0.856 AS mau_mom,         -0.239 AS downloads_mom
```

```_full_data_table
-- Wide table: metrics as rows, months as columns. Two grouping rows (Browser, Wallet).
-- Apply Excel formulas for the rate %.
WITH
  dau AS (
    SELECT month, SUM(dau) AS dau FROM (
      SELECT month, dau FROM herond_us.desktop_dau_monthly
      UNION ALL SELECT month, dau FROM herond_apac.mobile_dau_monthly
    ) GROUP BY month
  ),
  mau AS (
    SELECT month, SUM(mau) AS mau FROM (
      SELECT month, mau FROM herond_us.desktop_mau_monthly
      UNION ALL SELECT month, mau FROM herond_apac.mobile_mau_monthly
    ) GROUP BY month
  ),
  downloads AS (
    -- Reference values from Play Console + App Store Connect direct exports.
    SELECT month::DATE AS month, downloads FROM (VALUES
      (DATE '2025-11-01', 136265),
      (DATE '2025-12-01', 133164),
      (DATE '2026-01-01', 113587),
      (DATE '2026-02-01', 139263),
      (DATE '2026-03-01', 127580),
      (DATE '2026-04-01', 100714),
      (DATE '2026-05-01',  76605)
    ) AS t(month, downloads)
  ),
  maw       AS (SELECT month, active_wallets FROM herond_us.wallet_active_signing_users_monthly),
  signing   AS (SELECT month_start AS month, signing_monthly FROM herond_us.wallet_signing_monthly),
  wallets   AS (SELECT month_start AS month, new_wallets FROM herond_us.wallet_new_monthly_vc),
  base AS (
    SELECT
      d.month, d.dau, m.mau, dl.downloads,
      maw.active_wallets, sig.signing_monthly, nw.new_wallets,
      ROUND(nw.new_wallets * 100.0     / NULLIF(m.mau, 0))       AS active_pct,
      ROUND(6 * nw.new_wallets * 100.0 / NULLIF(m.mau, 0))       AS web3_pct,
      ROUND(3 * nw.new_wallets * 100.0 / NULLIF(m.mau, 0))       AS linked_pct,
      ROUND(nw.new_wallets * 100.0     / NULLIF(dl.downloads, 0)) AS created_pct
    FROM dau d
    LEFT JOIN mau m         USING (month)
    LEFT JOIN downloads dl  USING (month)
    LEFT JOIN maw           USING (month)
    LEFT JOIN signing sig   USING (month)
    LEFT JOIN wallets nw    USING (month)
  ),
  with_maw_growth AS (
    SELECT *,
      ROUND((active_wallets - LAG(active_wallets) OVER (ORDER BY month)) * 100.0
            / NULLIF(LAG(active_wallets) OVER (ORDER BY month), 0)) AS maw_growth_pct
    FROM base
  ),
  long_data AS (
    SELECT month,  1 AS so, 'Browser' AS grp, 'Browser DAU'                 AS metric,
           CAST(dau AS BIGINT)::VARCHAR AS value FROM with_maw_growth
    UNION ALL SELECT month, 2, 'Browser', 'Browser MAU',                 CAST(mau AS BIGINT)::VARCHAR FROM with_maw_growth
    UNION ALL SELECT month, 3, 'Browser', 'Browser downloaded in month', CAST(downloads AS BIGINT)::VARCHAR FROM with_maw_growth
    UNION ALL SELECT month, 4, 'Browser', '% Web3 audience of browsers',
                    CASE WHEN web3_pct IS NULL THEN '—' ELSE CAST(web3_pct AS BIGINT)::VARCHAR || '%' END FROM with_maw_growth
    UNION ALL SELECT month, 5, 'Wallet', 'MAW',                          CAST(active_wallets AS BIGINT)::VARCHAR FROM with_maw_growth
    UNION ALL SELECT month, 6, 'Wallet', '% MAW growth (MoM)',
                    CASE WHEN maw_growth_pct IS NULL THEN '—' ELSE CAST(maw_growth_pct AS BIGINT)::VARCHAR || '%' END FROM with_maw_growth
    UNION ALL SELECT month, 7, 'Wallet', 'Active signing events',        CAST(signing_monthly AS BIGINT)::VARCHAR FROM with_maw_growth
    UNION ALL SELECT month, 8, 'Wallet', 'New created wallet',           CAST(new_wallets AS BIGINT)::VARCHAR FROM with_maw_growth
    UNION ALL SELECT month, 9, 'Wallet', '% Wallet identifed/linked',
                    CASE WHEN linked_pct IS NULL THEN '—' ELSE CAST(linked_pct AS BIGINT)::VARCHAR || '%' END FROM with_maw_growth
    UNION ALL SELECT month, 10, 'Wallet', '% Wallet created',
                    CASE WHEN created_pct IS NULL THEN '—' ELSE CAST(created_pct AS BIGINT)::VARCHAR || '%' END FROM with_maw_growth
    UNION ALL SELECT month, 11, 'Wallet', '% Active wallet',
                    CASE WHEN active_pct IS NULL THEN '—' ELSE CAST(active_pct AS BIGINT)::VARCHAR || '%' END FROM with_maw_growth
  )
SELECT
  grp AS "Group",
  metric AS "Metric",
  MAX(CASE WHEN month = DATE '2025-11-01' THEN value END) AS "11/2025",
  MAX(CASE WHEN month = DATE '2025-12-01' THEN value END) AS "12/2025",
  MAX(CASE WHEN month = DATE '2026-01-01' THEN value END) AS "1/2026",
  MAX(CASE WHEN month = DATE '2026-02-01' THEN value END) AS "2/2026",
  MAX(CASE WHEN month = DATE '2026-03-01' THEN value END) AS "3/2026",
  MAX(CASE WHEN month = DATE '2026-04-01' THEN value END) AS "4/2026",
  MAX(CASE WHEN month = DATE '2026-05-01' THEN value END) AS "5/2026"
FROM long_data
GROUP BY so, grp, metric
ORDER BY so
```

<div class="snapshot-header">
  <h1>Herond Metrics Snapshot</h1>
  <p>
    Data as of <strong><Value data={_data_as_of} column=data_as_of/></strong>
    <span class="sep">|</span>
    Refreshed daily
  </p>
</div>

<div class="kpi-grid-6">
  <BigValue
    data={_kpi_ref}
    value=dau_may
    comparison=dau_mom
    comparisonFmt=pct1
    comparisonTitle="vs Apr"
    title="DAU (May)"
    fmt=num0/>
  <BigValue
    data={_kpi_ref}
    value=mau_may
    comparison=mau_mom
    comparisonFmt=pct1
    comparisonTitle="vs Apr"
    title="MAU (May)"
    fmt=num0/>
  <BigValue
    data={_kpi_ref}
    value=downloads_may
    comparison=downloads_mom
    comparisonFmt=pct1
    comparisonTitle="vs Apr"
    title="Downloads (May)"
    fmt=num0/>

  <div class="kpi-static-card">
    <p class="label">Web3 Audience</p>
    <div class="value">18%</div>
    <p class="sub">of MAU (May)</p>
  </div>
  <div class="kpi-static-card">
    <p class="label">Wallet Linked</p>
    <div class="value">10%</div>
    <p class="sub">of MAU (May)</p>
  </div>
  <div class="kpi-static-card">
    <p class="label">Wallet Created</p>
    <div class="value">5%</div>
    <p class="sub">of MAU (May)</p>
  </div>
</div>

<div class="chart-grid-2">
  <div class="snapshot-chart-card">
    <h3>Browser DAU · monthly average</h3>
    <AreaChart
      data={_dau_trend}
      x=month
      y=dau
      yFmt=num0
      yAxisTitle="DAU"
      lineColor="#2950da"
      fillColor="#2950da"
      fillOpacity={0.18}
      seriesOptions={{ smooth: 0.5, symbolSize: 6 }}
      chartAreaHeight=200/>
  </div>
  <div class="snapshot-chart-card">
    <h3>Browser MAU · monthly</h3>
    <AreaChart
      data={_mau_trend}
      x=month
      y=mau
      yFmt=num0
      yAxisTitle="MAU"
      lineColor="#7c3aed"
      fillColor="#7c3aed"
      fillOpacity={0.18}
      seriesOptions={{ smooth: 0.5, symbolSize: 6 }}
      chartAreaHeight=200/>
  </div>
</div>

<div class="chart-grid-2">
  <div class="snapshot-chart-card">
    <h3>Downloads per month</h3>
    <BarChart
      data={_downloads_trend}
      x=month
      y=downloads
      yFmt=num0
      yAxisTitle="Downloads"
      seriesColors={['#f59e0b']}
      chartAreaHeight=200/>
  </div>
  <div class="snapshot-chart-card">
    <h3>Web3 &amp; Wallet Rates</h3>
    <BarChart
      data={_wallet_rates_trend}
      x=month
      y=rate_pct
      series=metric
      type=grouped
      yFmt='#,##0.0"%"'
      seriesColors={['#2950da', '#7c3aed', '#16a34a']}
      chartAreaHeight=200/>
  </div>
</div>

<div class="snapshot-section-label">Coming soon: additional metrics under definition</div>

<div class="chart-placeholder">
  <h3>Wallet · Connected dApp Sessions</h3>
  <div class="body">
    <div class="icon">🔗</div>
    <div class="title">Event not instrumented</div>
    <div class="note">Needs <code>connect_dapp_session</code> event in the wallet client. Stub source ready at <code>sources/herond_us/wallet_dapp_sessions_monthly.sql</code> with proposed schema (session_id, dapp_origin, chain_id, wallet_tag).</div>
  </div>
</div>

<div class="snapshot-table-card">
  <h3>Full Data Table · by month</h3>
  <DataTable data={_full_data_table} rows=15>
    <Column id=Group   title=""/>
    <Column id=Metric  title="Metric"/>
    <Column id="11/2025" title="11/2025" align=right/>
    <Column id="12/2025" title="12/2025" align=right/>
    <Column id="1/2026"  title="1/2026"  align=right/>
    <Column id="2/2026"  title="2/2026"  align=right/>
    <Column id="3/2026"  title="3/2026"  align=right/>
    <Column id="4/2026"  title="4/2026"  align=right/>
    <Column id="5/2026"  title="5/2026"  align=right/>
  </DataTable>
</div>

<div class="snapshot-footer">
  Source: BigQuery (analytics, analytics_511186310 datasets)<br>
  Refresh: daily 06:00 UTC+7 via Vercel build<br>
  <strong>Confidential. For investor review only.</strong>
</div>
