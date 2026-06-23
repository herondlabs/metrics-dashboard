-- Source: Herond Point — session end-reason mix (last 60 days). Page: pages/herond-point.md
-- Output: end_reason, sessions
SELECT
  (SELECT value FROM UNNEST(parameters) WHERE key = 'end_reason') AS end_reason,
  COUNT(*) AS sessions
FROM `herond-browser-prod.analytics.events`
WHERE event_name = 'end_hp_session'
  AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
GROUP BY end_reason
ORDER BY sessions DESC
