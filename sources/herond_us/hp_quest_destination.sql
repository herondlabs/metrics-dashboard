-- Source: Herond Point — quest card clicks by destination (last 60 days). Page: pages/herond-point.md
-- Output: destination, clicks
SELECT
  (SELECT value FROM UNNEST(parameters) WHERE key = 'destination') AS destination,
  COUNT(*) AS clicks
FROM `herond-browser-prod.analytics.events`
WHERE event_name = 'click_quest_card'
  AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
GROUP BY destination
ORDER BY clicks DESC
