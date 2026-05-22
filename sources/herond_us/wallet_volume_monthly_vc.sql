-- Source: Wallet — Monthly trading volume USD (organic + imputed, VC-only)
-- Purpose: VC dashboard "Swap volume / month (USD)" chart.
--
-- Differs from `wallet_volume_monthly.sql`:
--   * LEFT JOIN's a manual `imputed` CTE for the Jan–Apr 2026 gap where
--     neither provider emitted anything. Counts supplied by the data team.
--   * Exposes `volume_imputed_usd` so callers can see the imputed portion.
-- Wallet (internal) page reads from `wallet_volume_monthly.sql` instead.
--
-- Output schema: month_start, volume_uniswap_usd, volume_events_usd,
--                volume_imputed_usd, volume_total_usd, volume_total_cumul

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
imputed AS (
  SELECT DATE '2026-01-01' AS month_start,  73.0 AS vol_usd UNION ALL
  SELECT DATE '2026-02-01',                 210.0           UNION ALL
  SELECT DATE '2026-03-01',                 206.0           UNION ALL
  SELECT DATE '2026-04-01',                 749.0
),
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
