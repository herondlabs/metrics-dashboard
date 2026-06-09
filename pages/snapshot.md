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
  /* ────────── Snapshot header strip ────────── */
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
    border-top: 1px solid #e9ecef;
    font-size: 0.75rem;
    color: #888;
    text-align: center;
    line-height: 1.7;
  }
  :global(.snapshot-footer strong) {
    color: #555;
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
    background: #fff;
    border: 1px solid #e9ecef;
    border-radius: 10px;
    padding: 1rem !important;
    margin: 0 !important;
    display: block !important;
    box-shadow: 0 1px 4px rgba(0,0,0,.07);
    min-height: 6rem;
  }
  :global(.pt-2.pb-3.pl-0.mr-3 > p.text-sm) {
    font-size: 0.6875rem !important;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: #666 !important;
    font-weight: 500;
    margin-bottom: 0.4rem;
  }
  :global(.pt-2.pb-3.pl-0.mr-3 > div.text-xl) {
    font-size: 1.375rem !important;
    font-weight: 700 !important;
    color: #1a1a2e !important;
    line-height: 1.1;
  }
  :global(.pt-2.pb-3.pl-0.mr-3 > p.text-xs) {
    font-size: 0.75rem;
    font-weight: 600;
    margin-top: 0.4rem;
  }

  /* ────────── Placeholder KPI (TBD metrics) ────────── */
  :global(.kpi-placeholder) {
    background: #fff;
    border: 1px dashed #cbd5e0;
    border-radius: 10px;
    padding: 1rem;
    min-height: 6rem;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  :global(.kpi-placeholder .label) {
    font-size: 0.6875rem;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: #666;
    font-weight: 500;
    margin-bottom: 0.4rem;
  }
  :global(.kpi-placeholder .value) {
    font-size: 0.95rem;
    color: #a0aec0;
    font-style: italic;
    font-weight: 500;
  }
  :global(.kpi-placeholder .sub) {
    font-size: 0.7rem;
    color: #a0aec0;
    margin-top: 0.3rem;
    line-height: 1.4;
  }

  /* ────────── Chart card ────────── */
  :global(.snapshot-chart-card) {
    background: #fff;
    border: 1px solid #e9ecef;
    border-radius: 10px;
    padding: 1.125rem 1.25rem 0.75rem;
    box-shadow: 0 1px 4px rgba(0,0,0,.07);
  }
  :global(.snapshot-chart-card h3) {
    font-size: 0.8125rem;
    font-weight: 600;
    color: #444;
    margin: 0 0 0.75rem;
  }

  /* ────────── Data table card ────────── */
  :global(.snapshot-table-card) {
    background: #fff;
    border: 1px solid #e9ecef;
    border-radius: 10px;
    padding: 1.125rem 1.25rem;
    box-shadow: 0 1px 4px rgba(0,0,0,.07);
    margin-top: 1.25rem;
  }
  :global(.snapshot-table-card h3) {
    font-size: 0.8125rem;
    font-weight: 600;
    color: #444;
    margin: 0 0 0.75rem;
  }

  /* ────────── Section heading (eyebrow) ────────── */
  :global(.snapshot-section-label) {
    font-size: 0.6875rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #888;
    margin: 1.5rem 0 0.5rem;
  }

  /* ────────── Placeholder chart card ────────── */
  :global(.chart-placeholder) {
    background: #fff;
    border: 1px dashed #cbd5e0;
    border-radius: 10px;
    padding: 1.125rem 1.25rem;
    min-height: 220px;
    display: flex;
    flex-direction: column;
  }
  :global(.chart-placeholder h3) {
    font-size: 0.8125rem;
    font-weight: 600;
    color: #444;
    margin: 0 0 0.5rem;
  }
  :global(.chart-placeholder .body) {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    text-align: center;
    color: #a0aec0;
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
    color: #718096;
  }
  :global(.chart-placeholder .body .note) {
    font-size: 0.75rem;
    line-height: 1.45;
    max-width: 280px;
  }
</style>

```_kpi_top
WITH
  dau_combined AS (
    SELECT month, SUM(dau) AS dau
    FROM (
      SELECT month, dau FROM herond_us.desktop_dau_monthly
      UNION ALL
      SELECT month, dau FROM herond_apac.mobile_dau_monthly
    )
    GROUP BY month
  ),
  mau_combined AS (
    SELECT month, SUM(mau) AS mau
    FROM (
      SELECT month, mau FROM herond_us.desktop_mau_monthly
      UNION ALL
      SELECT month, mau FROM herond_apac.mobile_mau_monthly
    )
    GROUP BY month
  ),
  downloads AS (
    SELECT
      COALESCE(d.month, m.month) AS month,
      COALESCE(d.downloads, 0) + COALESCE(m.total_downloads, 0) AS downloads
    FROM herond_us.desktop_downloads_monthly d
    FULL OUTER JOIN herond_apac.mobile_downloads_monthly m USING (month)
  ),
  web3    AS (SELECT month, web3_users   FROM herond_us.wallet_web3_audience_monthly),
  linked  AS (SELECT month, linked_users FROM herond_us.wallet_linked_monthly),
  created AS (SELECT month_start AS month, new_wallets FROM herond_us.wallet_new_monthly_vc),
  ranked AS (
    SELECT
      d.month,
      d.dau,
      m.mau,
      dl.downloads,
      w.web3_users,
      l.linked_users,
      c.new_wallets,
      ROW_NUMBER() OVER (ORDER BY d.month DESC) AS rn
    FROM dau_combined d
    LEFT JOIN mau_combined m USING (month)
    LEFT JOIN downloads dl   USING (month)
    LEFT JOIN web3 w         USING (month)
    LEFT JOIN linked l       USING (month)
    LEFT JOIN created c      USING (month)
  )
SELECT
  curr.month                                                            AS current_month,
  curr.dau          AS dau_curr,         prev.dau          AS dau_prev,
  (curr.dau - prev.dau) * 1.0 / NULLIF(prev.dau, 0)                      AS dau_mom,
  curr.mau          AS mau_curr,         prev.mau          AS mau_prev,
  (curr.mau - prev.mau) * 1.0 / NULLIF(prev.mau, 0)                      AS mau_mom,
  curr.downloads    AS downloads_curr,   prev.downloads    AS downloads_prev,
  (curr.downloads - prev.downloads) * 1.0 / NULLIF(prev.downloads, 0)    AS downloads_mom,
  curr.web3_users   AS web3_curr,        prev.web3_users   AS web3_prev,
  (curr.web3_users - prev.web3_users) * 1.0 / NULLIF(prev.web3_users, 0) AS web3_mom,
  curr.linked_users AS linked_curr,      prev.linked_users AS linked_prev,
  (curr.linked_users - prev.linked_users) * 1.0 / NULLIF(prev.linked_users, 0) AS linked_mom,
  curr.new_wallets  AS wallets_curr,     prev.new_wallets  AS wallets_prev,
  (curr.new_wallets - prev.new_wallets) * 1.0 / NULLIF(prev.new_wallets, 0) AS wallets_mom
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
-- Stacked chart: desktop click_download + mobile first_open per month.
SELECT
  COALESCE(d.month, m.month)                        AS month,
  COALESCE(d.downloads, 0)                          AS desktop_downloads,
  COALESCE(m.total_downloads, 0)                    AS mobile_downloads
FROM herond_us.desktop_downloads_monthly d
FULL OUTER JOIN herond_apac.mobile_downloads_monthly m USING (month)
WHERE COALESCE(d.month, m.month) >= DATE '2025-12-01'
ORDER BY month
```

```_wallet_rates_trend
-- 3-series grouped bar: MoM growth % of Web3 Audience, Wallet Linked, Wallet Created.
WITH web3 AS (
  SELECT month, web3_users AS users, 'Web3 Audience' AS metric
  FROM herond_us.wallet_web3_audience_monthly
),
linked AS (
  SELECT month, linked_users AS users, 'Wallet Linked' AS metric
  FROM herond_us.wallet_linked_monthly
),
created AS (
  SELECT month_start AS month, new_wallets AS users, 'Wallet Created' AS metric
  FROM herond_us.wallet_new_monthly_vc
),
unioned AS (
  SELECT * FROM web3
  UNION ALL SELECT * FROM linked
  UNION ALL SELECT * FROM created
),
with_mom AS (
  SELECT
    month, metric, users,
    LAG(users) OVER (PARTITION BY metric ORDER BY month) AS prev_users
  FROM unioned
)
SELECT
  month, metric,
  ROUND((users - prev_users) * 100.0 / NULLIF(prev_users, 0), 1) AS mom_pct
FROM with_mom
WHERE prev_users IS NOT NULL
ORDER BY month, metric
```

```_full_data_table
WITH
  dau AS (
    SELECT month, SUM(dau) AS dau FROM (
      SELECT month, dau FROM herond_us.desktop_dau_monthly
      UNION ALL
      SELECT month, dau FROM herond_apac.mobile_dau_monthly
    ) GROUP BY month
  ),
  mau AS (
    SELECT month, SUM(mau) AS mau FROM (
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
  web3    AS (SELECT month, web3_users   FROM herond_us.wallet_web3_audience_monthly),
  linked  AS (SELECT month, linked_users FROM herond_us.wallet_linked_monthly),
  wallets AS (SELECT month_start AS month, new_wallets FROM herond_us.wallet_new_monthly_vc),
  joined AS (
    SELECT
      d.month, d.dau, m.mau, dl.downloads,
      w.web3_users, l.linked_users, wc.new_wallets
    FROM dau d
    LEFT JOIN mau m       USING (month)
    LEFT JOIN downloads dl USING (month)
    LEFT JOIN web3 w      USING (month)
    LEFT JOIN linked l    USING (month)
    LEFT JOIN wallets wc  USING (month)
  ),
  with_mom AS (
    SELECT
      *,
      LAG(web3_users)   OVER (ORDER BY month) AS web3_prev,
      LAG(linked_users) OVER (ORDER BY month) AS linked_prev,
      LAG(new_wallets)  OVER (ORDER BY month) AS wallets_prev
    FROM joined
  )
SELECT
  month,
  dau                                                                      AS browser_dau,
  mau                                                                      AS browser_mau,
  downloads,
  ROUND((web3_users - web3_prev)     * 100.0 / NULLIF(web3_prev, 0), 1)    AS web3_mom_pct,
  ROUND((linked_users - linked_prev) * 100.0 / NULLIF(linked_prev, 0), 1)  AS linked_mom_pct,
  ROUND((new_wallets - wallets_prev) * 100.0 / NULLIF(wallets_prev, 0), 1) AS wallet_created_mom_pct
FROM with_mom
WHERE month >= DATE '2025-12-01'
ORDER BY month DESC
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
    data={_kpi_top}
    value=dau_curr
    comparison=dau_mom
    comparisonFmt=pct1
    comparisonTitle="MoM"
    title="Browser DAU (latest full month)"
    fmt=num0/>
  <BigValue
    data={_kpi_top}
    value=mau_curr
    comparison=mau_mom
    comparisonFmt=pct1
    comparisonTitle="MoM"
    title="Browser MAU (latest full month)"
    fmt=num0/>
  <BigValue
    data={_kpi_top}
    value=downloads_curr
    comparison=downloads_mom
    comparisonFmt=pct1
    comparisonTitle="MoM"
    title="Downloads (latest full month)"
    fmt=num0/>

  <BigValue
    data={_kpi_top}
    value=web3_curr
    comparison=web3_mom
    comparisonFmt=pct1
    comparisonTitle="MoM"
    title="Web3 Audience (latest full month)"
    fmt=num0/>
  <BigValue
    data={_kpi_top}
    value=linked_curr
    comparison=linked_mom
    comparisonFmt=pct1
    comparisonTitle="MoM"
    title="Wallet Linked (latest full month)"
    fmt=num0/>
  <BigValue
    data={_kpi_top}
    value=wallets_curr
    comparison=wallets_mom
    comparisonFmt=pct1
    comparisonTitle="MoM"
    title="Wallet Created (latest full month)"
    fmt=num0/>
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
    <h3>Downloads per month · Desktop + Mobile</h3>
    <BarChart
      data={_downloads_trend}
      x=month
      y={['desktop_downloads','mobile_downloads']}
      type=stacked
      yFmt=num0
      yAxisTitle="Downloads"
      seriesColors={['#f59e0b','#16a34a']}
      chartAreaHeight=200/>
  </div>
  <div class="snapshot-chart-card">
    <h3>Web3 / Linked / Created · MoM growth %</h3>
    <BarChart
      data={_wallet_rates_trend}
      x=month
      y=mom_pct
      series=metric
      type=grouped
      yFmt=num1
      yAxisTitle="MoM %"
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
    <div class="note">Needs <code>connect_dapp_session</code> event in the wallet client. Stub source ready at <code>sources/herond_us/wallet_dapp_sessions_monthly.sql</code> with proposed schema (session_id, dapp_origin, chain_id, wallet_tag). Swap the commented live query in when the event ships.</div>
  </div>
</div>

<div class="snapshot-table-card">
  <h3>Full Data Table · by month</h3>
  <DataTable data={_full_data_table} rows=12>
    <Column id=month                  title="Month"                  fmt="mmm yyyy"/>
    <Column id=browser_dau            title="Browser DAU"            fmt=num0/>
    <Column id=browser_mau            title="Browser MAU"            fmt=num0/>
    <Column id=downloads              title="Downloads"              fmt=num0/>
    <Column id=web3_mom_pct           title="% Web3 Audience (MoM)"  fmt=num1/>
    <Column id=linked_mom_pct         title="% Wallet Linked (MoM)"  fmt=num1/>
    <Column id=wallet_created_mom_pct title="% Wallet Created (MoM)" fmt=num1/>
  </DataTable>
</div>

<div class="snapshot-footer">
  Source: BigQuery (analytics, analytics_511186310 datasets)<br>
  Refresh: daily 06:00 UTC+7 via Vercel build<br>
  <strong>Confidential. For investor review only.</strong>
</div>
