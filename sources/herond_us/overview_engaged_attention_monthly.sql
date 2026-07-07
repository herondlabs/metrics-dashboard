-- Desktop monthly engaged minutes (last 12 complete months). Pairs with the weekly
-- version for the Month-mode north-star. engagement_time_msec is a real signal.
WITH base AS (
  SELECT DATE_TRUNC(DATE(event_timestamp), MONTH) AS month,
    SAFE_CAST((SELECT value FROM UNNEST(parameters) WHERE key = 'engagement_time_msec') AS INT64) AS msec
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) >= DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 12 MONTH)
    AND DATE(event_timestamp) < DATE_TRUNC(CURRENT_DATE(), MONTH)
    AND event_name = 'user_engagement'
    AND platform IN ('winx64-bc', 'winia32-bc', 'osxarm64-bc', 'osx-bc')
)
SELECT month, ROUND(SUM(msec) / 60000.0) AS engaged_minutes
FROM base WHERE msec > 0 GROUP BY 1 ORDER BY 1
