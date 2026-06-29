-- Source: DS8 — OS Version Breakdown (Eden's Browser Dashboard 2.0)
-- Page: 4 — Demographics
-- Notes:
--   * Top 15 OS+OS_version combinations by users. Aggregate breakdown.
--   * @DS_START_DATE / @DS_END_DATE replaced with last 30 days.

SELECT
  device.operating_system AS os,
  device.operating_system_version AS os_version,
  COUNT(DISTINCT user_pseudo_id) AS users
FROM `herond-browser-prod.analytics_511186310.events_*`
WHERE event_name = 'user_engagement'
  AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY))
    AND FORMAT_DATE('%Y%m%d', CURRENT_DATE())
GROUP BY 1, 2
ORDER BY 3 DESC
LIMIT 15
