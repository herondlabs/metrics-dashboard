-- Desktop weekly engaged attention — total engaged minutes per ISO week from
-- analytics.events `engagement_time_msec` (the same browser signal the desktop
-- median-engagement chart uses; a real measurement, not the estimated session
-- count). UNION'd with the mobile source in-page for the company north-star.
-- Last ~13 complete weeks; current partial week excluded.

WITH base AS (
  SELECT
    DATE_TRUNC(DATE(event_timestamp), WEEK(MONDAY)) AS week_start,
    SAFE_CAST((SELECT value FROM UNNEST(parameters) WHERE key = 'engagement_time_msec') AS INT64) AS msec
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) >= DATE_SUB(DATE_TRUNC(CURRENT_DATE(), WEEK(MONDAY)), INTERVAL 13 WEEK)
    AND DATE(event_timestamp) <  DATE_TRUNC(CURRENT_DATE(), WEEK(MONDAY))
    AND event_name = 'user_engagement'
    AND platform IN ('winx64-bc', 'winia32-bc', 'osxarm64-bc', 'osx-bc')
)
SELECT
  week_start,
  ROUND(SUM(msec) / 60000.0) AS engaged_minutes
FROM base
WHERE msec > 0
GROUP BY 1
ORDER BY 1
