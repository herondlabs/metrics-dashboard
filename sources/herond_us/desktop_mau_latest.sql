-- Desktop MAU (Windows + macOS) tháng gần nhất đầy đủ (exclude tháng hiện tại)
-- Single-row output: { value }

WITH monthly AS (
  SELECT
    DATE_TRUNC(DATE(event_timestamp), MONTH) AS month,
    COUNT(DISTINCT (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id')) AS mau
  FROM `herond-browser-prod.analytics.events`
  WHERE event_name = 'user_engagement'
    AND platform IN ('winx64-bc', 'winia32-bc', 'osxarm64-bc', 'osx-bc')
    AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 6 MONTH)
  GROUP BY 1
)
SELECT mau AS value
FROM monthly
WHERE month < DATE_TRUNC(CURRENT_DATE(), MONTH)
ORDER BY month DESC
LIMIT 1
