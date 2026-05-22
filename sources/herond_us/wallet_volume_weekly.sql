-- Source: Wallet — Weekly trading volume (USD)
-- Purpose: Internal Web3 dashboard volume-trend chart.
-- Origin:  index(3).html queries #3a (Uniswap Campaign) + #3b (swap_volume events).
--
-- Notes:
--   * Uniswap Campaign: validated swaps, $ value from valueUSD struct.
--     Covers Nov–Dec 2025 (campaign window) — no rows after.
--   * swap_volume event: instrumented May 2026 → very sparse early data.
--   * ⚠ Jan–Apr 2026 gap exists because neither source emitted in that window.
--     Document this gap in the UI; do not interpolate.
--
-- Output schema: week_start, volume_uniswap_usd, volume_events_usd, volume_total_usd

WITH uniswap AS (
  SELECT
    DATE_TRUNC(DATE(collectedAt), WEEK(MONDAY)) AS week_start,
    SUM(COALESCE(valueUSD.float, CAST(valueUSD.integer AS FLOAT64))) AS vol
  FROM `herond-browser-prod.analytics.uniswap-campaign`
  WHERE collectedAt >= '2025-11-01'
    AND status = 'validated'
  GROUP BY 1
),
events AS (
  SELECT
    DATE_TRUNC(DATE(event_timestamp), WEEK(MONDAY)) AS week_start,
    SUM(CAST(p.value AS FLOAT64)) AS vol
  FROM `herond-browser-prod.analytics.events`, UNNEST(parameters) AS p
  WHERE event_timestamp >= '2025-11-01'
    AND event_name = 'swap_volume'
    AND p.key = 'volume_usd'
  GROUP BY 1
),
weeks AS (
  SELECT week_start FROM uniswap
  UNION DISTINCT
  SELECT week_start FROM events
)
SELECT
  w.week_start,
  COALESCE(u.vol, 0) AS volume_uniswap_usd,
  COALESCE(e.vol, 0) AS volume_events_usd,
  COALESCE(u.vol, 0) + COALESCE(e.vol, 0) AS volume_total_usd
FROM weeks w
LEFT JOIN uniswap u USING (week_start)
LEFT JOIN events  e USING (week_start)
ORDER BY 1
