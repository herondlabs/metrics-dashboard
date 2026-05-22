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
  SELECT DATE '2025-12-01' AS month_start, 1523 AS new_wallets UNION ALL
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
)
SELECT
  month_start,
  new_wallets,
  SUM(new_wallets) OVER (ORDER BY month_start) AS wallets_cumul
FROM combined
ORDER BY month_start
