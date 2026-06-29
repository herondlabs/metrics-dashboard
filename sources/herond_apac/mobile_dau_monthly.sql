-- Source: Mobile — Average daily DAU per month
-- Purpose: Snapshot page Browser-DAU trend chart (Nov 2025 → current).
--
-- Semantics:
--   * For each calendar month, compute distinct active users PER DAY then AVG
--     across days in the month — matches reference dashboard layout.
--   * Identity: user_pseudo_id (Firebase native — same as mobile_scorecards_wow).
--   * Excludes current partial month.
--   * Filters `events_intraday_*` partial export tables via NOT LIKE 'intraday_%'.
--
-- Output schema: month, dau

WITH daily AS (
  SELECT
    PARSE_DATE('%Y%m%d', _TABLE_SUFFIX) AS event_date,
    COUNT(DISTINCT user_pseudo_id) AS dau
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX BETWEEN '20251101'
    AND FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY))
    AND _TABLE_SUFFIX NOT LIKE 'intraday_%'
    AND event_name = 'user_engagement'
  GROUP BY 1
)
SELECT
  DATE_TRUNC(event_date, MONTH) AS month,
  ROUND(AVG(dau)) AS dau
FROM daily
WHERE event_date < DATE_TRUNC(CURRENT_DATE(), MONTH)
GROUP BY 1
ORDER BY 1
