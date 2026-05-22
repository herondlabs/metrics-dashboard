-- Source: Wallet — 7D First-Transaction Retention by Cohort Month (organic)
-- Purpose: Internal Wallet dashboard activation/retention chart.
-- Origin:  index(3).html query #9 — switched cohort grouping to MONTH and added
--          organic filter (NOT EXISTS script param) to match the rest of the wallet pipeline.
--
-- Notes:
--   * Cohort = users who reached wallet_created_success_screen in a given calendar month.
--   * "Retained" = executed any view_swap_transaction_success within 168 hours (7D)
--     of THAT USER'S own creation timestamp (not 7D after cohort boundary).
--   * retention_pct is rounded to 2dp.
--
-- Output schema: cohort_month, creators, retained_7d, retention_pct

WITH wc AS (
  SELECT
    user_id,
    MIN(event_timestamp) AS created_at,
    DATE_TRUNC(DATE(MIN(event_timestamp)), MONTH) AS cohort_month
  FROM `herond-browser-prod.analytics.events`
  WHERE event_name = 'view_onboarding_wallet_created_success_screen'
    AND event_timestamp >= '2025-11-01'
    AND user_id IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'script')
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
    AND NOT EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'script')
  GROUP BY user_id
)
SELECT
  wc.cohort_month,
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
