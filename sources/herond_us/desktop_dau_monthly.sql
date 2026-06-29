-- Source: Desktop — Average daily DAU per month
-- Purpose: Snapshot page Browser-DAU trend chart (Nov 2025 → current).
--
-- Semantics:
--   * For each calendar month, compute distinct active users PER DAY then AVG
--     across days in the month. Matches reference dashboard "Browser DAU" column
--     (monthly average of daily DAU, not unique users across the whole month).
--   * Identity: COALESCE(user_id, device_id-from-engagement) — same rule as
--     desktop_scorecards_wow.sql so values are consistent across the dashboard.
--   * Excludes current partial month to avoid down-biased point at the right edge.
--
-- Output schema: month, dau

WITH daily AS (
  SELECT
    DATE(event_timestamp) AS event_date,
    COUNT(DISTINCT
      CASE
        WHEN user_id IS NOT NULL AND user_id != '' THEN user_id
        WHEN event_name = 'user_engagement' THEN (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id')
      END
    ) AS dau
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) >= '2025-11-01'
    AND DATE(event_timestamp) < CURRENT_DATE()
    AND ((user_id IS NOT NULL AND user_id != '') OR event_name = 'user_engagement')
  GROUP BY 1
)
SELECT
  DATE_TRUNC(event_date, MONTH) AS month,
  ROUND(AVG(dau)) AS dau
FROM daily
WHERE event_date < DATE_TRUNC(CURRENT_DATE(), MONTH)   -- exclude current partial month
GROUP BY 1
ORDER BY 1
