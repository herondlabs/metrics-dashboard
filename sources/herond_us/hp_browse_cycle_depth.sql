-- Source: Herond Point — browse cycles by position-in-day (last 60 days). Page: pages/herond-point.md
-- Output: cycle_in_day, cycles
SELECT
  SAFE_CAST((SELECT value FROM UNNEST(parameters) WHERE key = 'cycle_in_day') AS INT64) AS cycle_in_day,
  COUNT(*) AS cycles
FROM `herond-browser-prod.analytics.events`
WHERE event_name = 'complete_browse_cycle'
  AND (SELECT value FROM UNNEST(parameters) WHERE key = 'status') = 'success'
  AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
GROUP BY cycle_in_day
HAVING cycle_in_day IS NOT NULL
ORDER BY cycle_in_day
