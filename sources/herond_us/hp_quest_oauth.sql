-- Source: Herond Point — completed social/OAuth quests by provider (last 60 days).
-- Page: pages/herond-point.md. Output: oauth_provider, completed
SELECT
  COALESCE((SELECT value FROM UNNEST(parameters) WHERE key = 'oauth_provider'), 'none / non-social') AS oauth_provider,
  COUNT(*) AS completed
FROM `herond-browser-prod.analytics.events`
WHERE event_name = 'complete_quest'
  AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
GROUP BY oauth_provider
ORDER BY completed DESC
