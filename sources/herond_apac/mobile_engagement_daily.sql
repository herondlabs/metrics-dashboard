-- Source: DS7-Engagement Mobile (derived — not yet in Eden's batch)
-- Page: 2 — Engagement
-- Notes:
--   * Pairs with DS8-Engagement Desktop (desktop_engagement_daily). Schema matches:
--       date, platform, median_engagement_sec, sessions_per_dau
--   * Median engagement: APPROX_QUANTILES(engagement_time_msec) OFFSET(50) → seconds.
--   * sessions_per_dau: COUNT DISTINCT (user_pseudo_id || ga_session_id) / COUNT DISTINCT user_pseudo_id.
--     Mobile has a standard ga_session_id from Firebase, not NULL like the Desktop session_id.
--   * Date range: last 200 days, excluding today (incomplete).

SELECT
  PARSE_DATE('%Y%m%d', event_date) AS date,
  device.operating_system AS platform,
  ROUND(APPROX_QUANTILES(
    IF(SAFE_CAST((SELECT value.int_value FROM UNNEST(event_params) WHERE key = 'engagement_time_msec') AS INT64) > 0,
       SAFE_CAST((SELECT value.int_value FROM UNNEST(event_params) WHERE key = 'engagement_time_msec') AS INT64),
       NULL),
    100 IGNORE NULLS)[OFFSET(50)] / 1000, 2) AS median_engagement_sec,
  ROUND(
    COUNT(DISTINCT
      CONCAT(user_pseudo_id,
             CAST((SELECT value.int_value FROM UNNEST(event_params) WHERE key = 'ga_session_id') AS STRING))
    ) * 1.0
    / NULLIF(COUNT(DISTINCT user_pseudo_id), 0),
  2) AS sessions_per_dau
FROM `herond-browser-prod.analytics_511186310.events_*`
WHERE event_name = 'user_engagement'
  AND device.operating_system IN ('Android', 'iOS')
  AND _TABLE_SUFFIX BETWEEN
    FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 200 DAY))
    AND FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY))
GROUP BY date, platform
ORDER BY date, platform
