-- Mobile MAU (Android + iOS) tháng gần nhất đầy đủ (exclude tháng hiện tại)
-- Single-row output: { value }

WITH monthly AS (
  SELECT
    DATE_TRUNC(PARSE_DATE('%Y%m%d', event_date), MONTH) AS month,
    COUNT(DISTINCT user_pseudo_id) AS mau
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX BETWEEN
    FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 6 MONTH))
    AND FORMAT_DATE('%Y%m%d', CURRENT_DATE())
    AND event_name = 'user_engagement'
    AND device.operating_system IN ('Android', 'iOS')
  GROUP BY 1
)
SELECT mau AS value
FROM monthly
WHERE month < DATE_TRUNC(CURRENT_DATE(), MONTH)
ORDER BY month DESC
LIMIT 1
