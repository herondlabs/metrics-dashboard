-- Source: Herond Point — session entry source / surface (last 60 days). Page: pages/herond-point.md
-- Output: entry, sessions
SELECT
  CONCAT(
    COALESCE((SELECT value FROM UNNEST(parameters) WHERE key = 'entry_source'), '—'),
    ' · ',
    COALESCE((SELECT value FROM UNNEST(parameters) WHERE key = 'surface_type'), '—')
  ) AS entry,
  COUNT(*) AS sessions
FROM `herond-browser-prod.analytics.events`
WHERE event_name = 'start_hp_session'
  AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
GROUP BY entry
ORDER BY sessions DESC
