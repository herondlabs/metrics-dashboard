-- Mobile MAU over 6 months by platform (Android, iOS) from Firebase user_engagement
-- Aggregate-only — output has only month + platform + count

SELECT
  DATE_TRUNC(PARSE_DATE('%Y%m%d', event_date), MONTH) AS month,
  device.operating_system AS platform,
  COUNT(DISTINCT user_pseudo_id) AS mau
FROM `herond-browser-prod.analytics_511186310.events_*`
WHERE _TABLE_SUFFIX BETWEEN
  FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 6 MONTH))
  AND FORMAT_DATE('%Y%m%d', CURRENT_DATE())
  AND event_name = 'user_engagement'
  AND device.operating_system IN ('Android', 'iOS')
GROUP BY 1, 2
ORDER BY 1, 2
