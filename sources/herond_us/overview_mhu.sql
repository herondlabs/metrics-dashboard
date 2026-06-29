-- Desktop Monthly Habitual Users: distinct users with >=10 active days in the
-- previous complete calendar month (monthly analogue of WHU's >=3 days/week).
WITH mb AS (
  SELECT DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 MONTH) AS m_start,
         DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 DAY)   AS m_end
),
days AS (
  SELECT
    CASE WHEN user_id IS NOT NULL AND user_id != '' THEN user_id
         WHEN event_name = 'user_engagement' THEN (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id') END AS id,
    DATE(event_timestamp) AS d
  FROM `herond-browser-prod.analytics.events`, mb
  WHERE DATE(event_timestamp) BETWEEN mb.m_start AND mb.m_end
    AND platform IN ('winx64-bc', 'winia32-bc', 'Windows', 'osxarm64-bc', 'osx-bc', 'macOS', 'Mac OS X')
    AND ((user_id IS NOT NULL AND user_id != '') OR event_name = 'user_engagement')
)
SELECT COUNT(*) AS mhu FROM (
  SELECT id, COUNT(DISTINCT d) AS ad FROM days WHERE id IS NOT NULL GROUP BY id HAVING COUNT(DISTINCT d) >= 10
)
