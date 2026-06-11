-- Source: DS6c — Device Category (Eden's Browser Dashboard 2.0)
-- Page: 4 — Demographics
-- Notes:
--   * mobile / tablet / smart_tv split. Donut chart input.
--   * @DS_START_DATE / @DS_END_DATE replaced with last 30 days.

SELECT
  device.category AS category,
  COUNT(DISTINCT user_pseudo_id) AS users
FROM `herond-browser-prod.analytics_511186310.events_*`
WHERE event_name = 'user_engagement'
  AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY))
    AND FORMAT_DATE('%Y%m%d', CURRENT_DATE())
GROUP BY 1
ORDER BY 2 DESC
