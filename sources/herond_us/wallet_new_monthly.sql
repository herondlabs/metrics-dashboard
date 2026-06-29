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
-- Organic-only. The VC narrative needs the data-pipeline gap filled in;
-- that variant lives in `wallet_new_monthly_vc.sql` and is referenced
-- only from `pages/snapshot.md`. Internal wallet page reads from this file
-- unmodified so the team sees real numbers.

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
-- Continuous month series from Nov 2025 through the current calendar month.
-- Without this, months with zero organic rows (e.g. Nov 2025 — wallet-created
-- event wasn't instrumented until mid-Dec) are absent from the chart's x-axis.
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
  COALESCE(o.new_wallets, 0) AS new_wallets,
  SUM(COALESCE(o.new_wallets, 0)) OVER (ORDER BY m.month_start) AS wallets_cumul
FROM month_series m
LEFT JOIN organic o USING (month_start)
ORDER BY m.month_start
