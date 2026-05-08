-- D30 retention cho cohorts mobile cài app 31-60 ngày trước
-- Cohort window 30 ngày để có đủ sample size + observation period đủ
-- Threshold suppression: chỉ show platform có cohort >= 100 users

WITH cohorts AS (
  SELECT
    user_pseudo_id,
    PARSE_DATE('%Y%m%d', event_date) AS cohort_date,
    device.operating_system AS platform
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE event_name = 'first_open'
    AND _TABLE_SUFFIX BETWEEN
      FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY))
      AND FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 31 DAY))
    AND device.operating_system IN ('Android', 'iOS')
),
activity AS (
  SELECT DISTINCT
    user_pseudo_id,
    PARSE_DATE('%Y%m%d', event_date) AS active_date
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE event_name = 'user_engagement'
    AND _TABLE_SUFFIX BETWEEN
      FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY))
      AND FORMAT_DATE('%Y%m%d', CURRENT_DATE())
)
SELECT
  c.platform,
  COUNT(DISTINCT c.user_pseudo_id) AS cohort_size,
  COUNT(DISTINCT IF(DATE_DIFF(a.active_date, c.cohort_date, DAY) BETWEEN 28 AND 32, c.user_pseudo_id, NULL)) AS d30_retained,
  ROUND(
    100.0 * COUNT(DISTINCT IF(DATE_DIFF(a.active_date, c.cohort_date, DAY) BETWEEN 28 AND 32, c.user_pseudo_id, NULL))
    / NULLIF(COUNT(DISTINCT c.user_pseudo_id), 0), 1
  ) AS d30_rate_pct
FROM cohorts c
LEFT JOIN activity a ON c.user_pseudo_id = a.user_pseudo_id
GROUP BY c.platform
HAVING cohort_size >= 100
ORDER BY platform
