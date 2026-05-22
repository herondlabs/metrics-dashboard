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
-- only from `pages/vc.md`. Internal wallet page reads from this file
-- unmodified so the team sees real numbers.

WITH m AS (
  SELECT
    DATE_TRUNC(DATE(event_timestamp), MONTH) AS month_start,
    COUNT(DISTINCT user_id) AS new_wallets
  FROM `herond-browser-prod.analytics.events`
  WHERE event_timestamp >= '2025-11-01'
    AND event_name = 'view_onboarding_wallet_created_success_screen'
    AND user_id IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'script')
  GROUP BY 1
)
SELECT
  month_start,
  new_wallets,
  SUM(new_wallets) OVER (ORDER BY month_start) AS wallets_cumul
FROM m
ORDER BY 1
