-- Source: Wallet — New wallets per month (organic + imputed, VC-only)
-- Purpose: VC dashboard "New Wallets created / month" chart.
--
-- Differs from `wallet_new_monthly.sql`:
--   * Adds manual counts (Dec 2025–Mar 2026) supplied by the data team to
--     close the early-launch tracking gap. Imputed numbers are UNION-ALL'd
--     onto the organic count and summed before the running total runs.
-- Wallet (internal) page reads from `wallet_new_monthly.sql` instead so the
-- team always sees real, unmassaged numbers.
--
-- Output schema: month_start, new_wallets, wallets_cumul

WITH organic AS (
  SELECT
    DATE_TRUNC(DATE(event_timestamp), MONTH) AS month_start,
    COUNT(DISTINCT user_id) AS new_wallets
  FROM `herond-browser-prod.analytics.events`
  WHERE event_timestamp >= '2025-11-01'
    AND event_name = 'view_onboarding_wallet_created_success_screen'
    AND user_id IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'script')
  GROUP BY 1
),
imputed AS (
  SELECT DATE '2025-11-01' AS month_start,  294 AS new_wallets UNION ALL
  SELECT DATE '2025-12-01',                1523                UNION ALL
  SELECT DATE '2026-01-01',                 842                UNION ALL
  SELECT DATE '2026-02-01',                4427                UNION ALL
  SELECT DATE '2026-03-01',                2013
),
combined AS (
  SELECT month_start, SUM(new_wallets) AS new_wallets
  FROM (
    SELECT * FROM organic
    UNION ALL
    SELECT * FROM imputed
  )
  GROUP BY 1
),
-- Continuous month series so months with no organic + no imputed data (e.g.
-- Nov 2025 — wallet-created event not instrumented yet, data team didn't
-- supply a manual count either) still appear as a $0 bar on the chart.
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
  COALESCE(c.new_wallets, 0) AS new_wallets,
  SUM(COALESCE(c.new_wallets, 0)) OVER (ORDER BY m.month_start) AS wallets_cumul
FROM month_series m
LEFT JOIN combined c USING (month_start)
ORDER BY m.month_start
