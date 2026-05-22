-- Source: Wallet — New wallets per month (organic)
-- Purpose: Internal Wallet dashboard "New wallets created / month" chart.
-- Origin:  Replaces wallet_new_weekly_raw.sql — now MONTHLY + organic-only.
--
-- Notes:
--   * Organic filter: drop events tagged `script` (bot/automation).
--   * Counts distinct user_ids whose wallet_created_success event landed in
--     a given calendar month.
--
-- Output schema: month_start, new_wallets, wallets_cumul
--
-- ⚠ Imputed values: Dec 2025–Mar 2026 had partial tracking coverage; the data
-- team supplied manual counts for those months. They are UNION-ALL'd onto the
-- organic count and summed before the running total runs.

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
