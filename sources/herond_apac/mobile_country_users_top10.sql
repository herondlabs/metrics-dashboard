-- Source: DS5 — Users by Country (Eden's Browser Dashboard 2.0)
-- Page: 4 — Demographics
-- Notes:
--   * Top 10 countries by total mobile MAU, breakdown Android vs iOS within each country.
--   * Subquery top-N pattern: identify top 10 first, then JOIN full data to keep the pivot.
--   * @DS_START_DATE / @DS_END_DATE replaced with last 30 days (appears twice — outer + top-N filter).

SELECT t.country, t.os, t.users
FROM (
  SELECT
    geo.country AS country,
    device.operating_system AS os,
    COUNT(DISTINCT user_pseudo_id) AS users
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE event_name = 'user_engagement'
    AND device.operating_system IN ('Android', 'iOS')
    AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY))
      AND FORMAT_DATE('%Y%m%d', CURRENT_DATE())
  GROUP BY 1, 2
) t
WHERE t.country IN (
  SELECT country FROM (
    SELECT geo.country AS country, COUNT(DISTINCT user_pseudo_id) AS total
    FROM `herond-browser-prod.analytics_511186310.events_*`
    WHERE event_name = 'user_engagement'
      AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY))
        AND FORMAT_DATE('%Y%m%d', CURRENT_DATE())
    GROUP BY 1
    ORDER BY 2 DESC
    LIMIT 10
  )
)
ORDER BY t.users DESC
