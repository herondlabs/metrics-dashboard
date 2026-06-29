-- Top 10 countries by mobile MAU (most recent 30 days)
-- Threshold suppression: only show countries with >= 100 users (k-anonymity)

WITH country_mau AS (
  SELECT
    geo.country AS country,
    COUNT(DISTINCT user_pseudo_id) AS users
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX BETWEEN
    FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY))
    AND FORMAT_DATE('%Y%m%d', CURRENT_DATE())
    AND event_name = 'user_engagement'
    AND geo.country IS NOT NULL
    AND geo.country != ''
  GROUP BY 1
  HAVING users >= 100
)
SELECT
  country,
  users,
  ROUND(100.0 * users / SUM(users) OVER (), 1) AS pct_share
FROM country_mau
ORDER BY users DESC
LIMIT 10
