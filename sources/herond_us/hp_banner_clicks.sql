-- Source: Herond Point — promo banner clicks by type → destination (last 60 days).
-- Page: pages/herond-point.md. Output: banner, clicks
SELECT
  CONCAT(
    COALESCE((SELECT value FROM UNNEST(parameters) WHERE key = 'banner_type'), '—'),
    ' → ',
    COALESCE((SELECT value FROM UNNEST(parameters) WHERE key = 'destination'), '—')
  ) AS banner,
  COUNT(*) AS clicks
FROM `herond-browser-prod.analytics.events`
WHERE event_name = 'click_banner'
  AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY)
GROUP BY banner
ORDER BY clicks DESC
