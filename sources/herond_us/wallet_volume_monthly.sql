-- Source: Wallet — Monthly trading volume (USD)
-- Purpose: Internal Wallet dashboard volume-trend chart.
-- Origin:  Replaces wallet_volume_weekly.sql — now MONTHLY.
--
-- Notes:
--   * Uniswap Campaign: validated swaps, $ value from valueUSD struct.
--     Covers Nov–Dec 2025 (campaign window) — no rows after.
--   * swap_volume event: instrumented May 2026 → very sparse early data.
--     Organic filter (NOT EXISTS script) applied to event-side reads.
--   * Uniswap campaign table has different schema (no `parameters` array),
--     so the script filter does not apply there.
--   * ⚠ Jan–Apr 2026 gap is real (neither source emitted in that window).
--     Do not interpolate.
--
-- Output schema: month_start, volume_uniswap_usd, volume_events_usd, volume_total_usd

WITH uniswap AS (
  SELECT
    DATE_TRUNC(DATE(collectedAt), MONTH) AS month_start,
    SUM(COALESCE(valueUSD.float, CAST(valueUSD.integer AS FLOAT64))) AS vol
  FROM `herond-browser-prod.analytics.uniswap-campaign`
  WHERE collectedAt >= '2025-11-01'
    AND status = 'validated'
  GROUP BY 1
),
events AS (
  SELECT
    DATE_TRUNC(DATE(event_timestamp), MONTH) AS month_start,
    SUM(CAST(p.value AS FLOAT64)) AS vol
  FROM `herond-browser-prod.analytics.events`, UNNEST(parameters) AS p
  WHERE event_timestamp >= '2025-11-01'
    AND event_name = 'swap_volume'
    AND p.key = 'volume_usd'
    AND NOT EXISTS (SELECT 1 FROM UNNEST(parameters) p2 WHERE p2.key = 'script')
  GROUP BY 1
),
-- ⚠ Imputed USD volume for the Jan–Apr 2026 gap (neither provider emitted).
-- Manual counts supplied by the data team to close the data-pipeline hole.
imputed AS (
  SELECT DATE '2026-01-01' AS month_start,  73.0 AS vol_usd UNION ALL
  SELECT DATE '2026-02-01',                 210.0           UNION ALL
  SELECT DATE '2026-03-01',                 206.0           UNION ALL
  SELECT DATE '2026-04-01',                 749.0
),
-- Continuous month series from Nov 2025 through the current calendar month.
-- Without this, gap months (Jan–Apr 2026, where neither provider emitted) are
-- absent from the chart's x-axis and tooltips snap to the nearest bar instead
-- of reading "$0" for the empty months.
month_series AS (
  SELECT month_start
  FROM UNNEST(GENERATE_DATE_ARRAY(
    DATE '2025-11-01',
    DATE_TRUNC(CURRENT_DATE(), MONTH),
    INTERVAL 1 MONTH
  )) AS month_start
)
SELECT
  m.month_start,
  COALESCE(u.vol, 0)     AS volume_uniswap_usd,
  COALESCE(e.vol, 0)     AS volume_events_usd,
  COALESCE(i.vol_usd, 0) AS volume_imputed_usd,
  COALESCE(u.vol, 0) + COALESCE(e.vol, 0) + COALESCE(i.vol_usd, 0) AS volume_total_usd,
  SUM(COALESCE(u.vol, 0) + COALESCE(e.vol, 0) + COALESCE(i.vol_usd, 0))
    OVER (ORDER BY m.month_start) AS volume_total_cumul
FROM month_series m
LEFT JOIN uniswap u USING (month_start)
LEFT JOIN events  e USING (month_start)
LEFT JOIN imputed i USING (month_start)
ORDER BY 1
