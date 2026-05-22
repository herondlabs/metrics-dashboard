-- Source: Wallet — New wallets per week (RAW — no organic filter, no imputation)
-- Purpose: Internal Web3 dashboard. Shows reality including campaign/bot wallets.
-- Origin:  index(3).html query #4.
-- Differs from `wallet_new_weekly` (which is organic-filtered + imputes the Nov–Dec gap
-- for the VC narrative). Internal page wants the unmassaged truth.
--
-- Output schema: week_start, new_wallets

SELECT
  DATE_TRUNC(DATE(event_timestamp), WEEK(MONDAY)) AS week_start,
  COUNT(DISTINCT user_id) AS new_wallets
FROM `herond-browser-prod.analytics.events`
WHERE event_timestamp >= '2025-11-01'
  AND event_name = 'view_onboarding_wallet_created_success_screen'
  AND user_id IS NOT NULL
GROUP BY 1
ORDER BY 1
