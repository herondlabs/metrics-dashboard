-- Source: Herond Point — daily earners + session starts + events (last 60 days).
-- Page: pages/herond-point.md. (hp_session_id is a constant — see hp_kpi.sql — so we use
--   user_id for earners and the start_hp_session event for sessions.)
-- Output: date, active_earners, session_starts, hp_events
SELECT
  DATE(event_timestamp) AS date,
  COUNT(DISTINCT user_id)                  AS active_earners,
  COUNTIF(event_name = 'start_hp_session') AS session_starts,
  COUNT(*)                                 AS hp_events
FROM `herond-browser-prod.analytics.events`
WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
  AND EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'hp_session_id')
GROUP BY date
ORDER BY date
