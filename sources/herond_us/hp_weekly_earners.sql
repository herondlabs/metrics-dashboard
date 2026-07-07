-- Source: Herond Point weekly active earners + events (last ~12 ISO weeks).
-- Page: Herond Point (North-star + Growth). Earners = distinct logged-in user_id
-- carrying an HP event (a floor; user_id is missing on many HP events).
SELECT
  DATE_TRUNC(DATE(event_timestamp), WEEK(MONDAY)) AS week_start,
  COUNT(DISTINCT IF(user_id NOT IN ('', '0'), user_id, NULL)) AS active_earners,
  COUNT(*) AS hp_events,
  COUNTIF(event_name = 'start_hp_session') AS session_starts
FROM `herond-browser-prod.analytics.events`
WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 84 DAY)
  AND EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'hp_session_id')
GROUP BY 1
ORDER BY 1
