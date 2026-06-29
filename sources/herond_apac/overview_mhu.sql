-- Mobile Monthly Habitual Users: >=10 active days in the previous complete month.
WITH mb AS (
  SELECT FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 MONTH)) AS m_start,
         FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 DAY))   AS m_end
),
days AS (
  SELECT user_pseudo_id AS id, _TABLE_SUFFIX AS d
  FROM `herond-browser-prod.analytics_511186310.events_*`, mb
  WHERE _TABLE_SUFFIX BETWEEN mb.m_start AND mb.m_end
    AND event_name = 'user_engagement'
    AND device.operating_system IN ('Android', 'iOS')
)
SELECT COUNT(*) AS mhu FROM (
  SELECT id, COUNT(DISTINCT d) AS ad FROM days GROUP BY id HAVING COUNT(DISTINCT d) >= 10
)
