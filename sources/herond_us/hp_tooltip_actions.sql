-- Source: Herond Point — in-session tooltip interactions (last 60 days). Page: pages/herond-point.md
-- Output: action, events
SELECT
  (SELECT value FROM UNNEST(parameters) WHERE key = 'action') AS action,
  COUNT(*) AS events
FROM `herond-browser-prod.analytics.events`
WHERE event_name = 'click_tooltip'
  AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
GROUP BY action
ORDER BY events DESC
