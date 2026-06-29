-- Source: Herond Point — every HP event by volume (last 60 days). "Show everything" overview.
-- Page: pages/herond-point.md. Marker = `hp_session_id`. Output: event_name, events, identified_users, first_seen
SELECT
  event_name,
  COUNT(*)               AS events,
  COUNT(DISTINCT user_id) AS identified_users,
  CAST(MIN(DATE(event_timestamp)) AS STRING) AS first_seen
FROM `herond-browser-prod.analytics.events`
WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
  AND EXISTS (SELECT 1 FROM UNNEST(parameters) p WHERE p.key = 'hp_session_id')
GROUP BY event_name
ORDER BY events DESC
