-- Source: Wallet — Total weekly active users (any event)
-- Purpose: Internal Web3 dashboard WAU chart (engagement proxy).
-- Origin:  index(3).html query #5.
--
-- Notes:
--   * COUNT(DISTINCT user_id) for any event in week — broad engagement proxy,
--     NOT wallet-connect specific.
--   * Different from `wallet_wau_weekly` (which targets connect-dApp event,
--     currently a placeholder).
--   * Spike in Apr 2026 (~464K WAU on Apr 6) coincides with onboarding surge —
--     check Retention tab for translation into transactions.
--
-- Output schema: week_start, wau

SELECT
  DATE_TRUNC(DATE(event_timestamp), WEEK(MONDAY)) AS week_start,
  COUNT(DISTINCT user_id) AS wau
FROM `herond-browser-prod.analytics.events`
WHERE event_timestamp >= '2025-11-01'
  AND user_id IS NOT NULL
GROUP BY 1
ORDER BY 1
