-- Source: Wallet — Monthly active users (organic, any event)
-- Purpose: Internal Wallet dashboard MAU chart (engagement proxy).
-- Origin:  Replaces wallet_active_users_weekly.sql — now MONTHLY + organic-only.
--
-- Notes:
--   * Organic filter: drop events tagged `script` (bot/automation).
--   * MAU = COUNT(DISTINCT user_id) for any event in the calendar month.
--   * Different from `wallet_wau_weekly` (connect-dApp event placeholder).
--
-- Output schema: month_start, mau

SELECT
  DATE_TRUNC(DATE(event_timestamp), MONTH) AS month_start,
  COUNT(DISTINCT user_id) AS mau
FROM `herond-browser-prod.analytics.events`
WHERE event_timestamp >= '2025-11-01'
  AND user_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'script')
GROUP BY 1
ORDER BY 1
