-- Top mobile markets by MAU in the previous complete calendar month.
WITH mb AS (
  SELECT FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 MONTH)) AS m_start,
         FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 DAY))   AS m_end
)
SELECT geo.country AS country, COUNT(DISTINCT user_pseudo_id) AS mau
FROM `herond-browser-prod.analytics_511186310.events_*`, mb
WHERE event_name = 'user_engagement'
  AND _TABLE_SUFFIX BETWEEN mb.m_start AND mb.m_end
GROUP BY 1
HAVING COUNT(DISTINCT user_pseudo_id) >= 100
ORDER BY mau DESC
LIMIT 8
