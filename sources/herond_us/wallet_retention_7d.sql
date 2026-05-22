-- Source: Wallet — 7D First-Transaction Retention by Cohort Week
-- Purpose: Internal Web3 dashboard activation/retention chart.
-- Origin:  index(3).html query #9.
--
-- Notes:
--   * Cohort = users who reached wallet_created_success_screen in a given week (MONDAY-anchored).
--   * "Retained" = executed any view_swap_transaction_success within 168 hours (7D) of creation.
--   * retention_pct is rounded to 2dp (matches HTML rendering).
--
-- Output schema: cohort_week, creators, retained_7d, retention_pct

WITH wc AS (
  SELECT
    user_id,
    MIN(event_timestamp) AS created_at,
    DATE_TRUNC(DATE(MIN(event_timestamp)), WEEK(MONDAY)) AS cohort_week
  FROM `herond-browser-prod.analytics.events`
  WHERE event_name = 'view_onboarding_wallet_created_success_screen'
    AND event_timestamp >= '2025-11-01'
    AND user_id IS NOT NULL
  GROUP BY user_id
),
fs AS (
  SELECT
    user_id,
    MIN(event_timestamp) AS first_swap_at
  FROM `herond-browser-prod.analytics.events`
  WHERE event_name = 'view_swap_transaction_success'
    AND event_timestamp >= '2025-11-01'
    AND user_id IS NOT NULL
  GROUP BY user_id
)
SELECT
  wc.cohort_week,
  COUNT(DISTINCT wc.user_id) AS creators,
  COUNT(DISTINCT CASE
    WHEN TIMESTAMP_DIFF(fs.first_swap_at, wc.created_at, HOUR) BETWEEN 0 AND 168
    THEN wc.user_id
  END) AS retained_7d,
  ROUND(SAFE_DIVIDE(
    COUNT(DISTINCT CASE
      WHEN TIMESTAMP_DIFF(fs.first_swap_at, wc.created_at, HOUR) BETWEEN 0 AND 168
      THEN wc.user_id
    END),
    COUNT(DISTINCT wc.user_id)
  ) * 100, 2) AS retention_pct
FROM wc LEFT JOIN fs USING (user_id)
GROUP BY 1
ORDER BY 1
