-- Source: Wallet · Wallet-Linked active users per month (organic)
-- Purpose: Snapshot KPI + trend.
--
-- Definition: distinct users in a calendar month who have a wallet attached
-- and used it. Proxy: any event in the month carrying `wallet_tag` parameter
-- (keyless / seed / private_key). A user reaching this state has completed
-- creation, import, or recovery and exercised the wallet at least once.
-- Organic filter applied (NOT EXISTS script parameter).
-- Current partial month excluded.
--
-- Output: month, linked_users

SELECT
  DATE_TRUNC(DATE(event_timestamp), MONTH) AS month,
  COUNT(DISTINCT user_id) AS linked_users
FROM `herond-browser-prod.analytics.events`
WHERE event_timestamp >= '2025-11-01'
  AND user_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'script')
  AND EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'wallet_tag')
  AND DATE_TRUNC(DATE(event_timestamp), MONTH) < DATE_TRUNC(CURRENT_DATE(), MONTH)
GROUP BY 1
ORDER BY 1
