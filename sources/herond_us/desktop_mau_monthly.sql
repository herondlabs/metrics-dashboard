-- Desktop MAU 6 tháng theo platform (Windows, macOS) từ user_engagement events
-- Aggregate-only, threshold suppression cho cohorts < 10

SELECT
  DATE_TRUNC(DATE(event_timestamp), MONTH) AS month,
  CASE
    WHEN platform IN ('winx64-bc', 'winia32-bc') THEN 'Windows'
    WHEN platform IN ('osxarm64-bc', 'osx-bc') THEN 'macOS'
  END AS platform,
  COUNT(DISTINCT (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id')) AS mau
FROM `herond-browser-prod.analytics.events`
WHERE event_name = 'user_engagement'
  AND platform IN ('winx64-bc', 'winia32-bc', 'osxarm64-bc', 'osx-bc')
  AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 6 MONTH)
GROUP BY 1, 2
HAVING mau >= 10
ORDER BY 1, 2
