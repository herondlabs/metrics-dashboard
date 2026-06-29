-- Source: Herond Point — daily check-in by day-in-cycle (7-day streak), last 60 days.
-- Page: pages/herond-point.md. Output: day_in_cycle, checkins, users
SELECT
  SAFE_CAST((SELECT value FROM UNNEST(parameters) WHERE key = 'day_in_cycle') AS INT64) AS day_in_cycle,
  COUNT(*)                AS checkins,
  COUNT(DISTINCT user_id) AS users
FROM `herond-browser-prod.analytics.events`
WHERE event_name = 'complete_daily_checkin'
  AND (SELECT value FROM UNNEST(parameters) WHERE key = 'status') = 'success'
  AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
GROUP BY day_in_cycle
HAVING day_in_cycle IS NOT NULL
ORDER BY day_in_cycle
