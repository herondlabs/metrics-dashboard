-- Source: DS7 — App Version Adoption (Eden's Browser Dashboard 2.0)
-- Page: 4 — Demographics
-- Notes:
--   * Users by app version. Spec không LIMIT — output có thể nhiều hàng nếu nhiều minor versions.
--   * @DS_START_DATE / @DS_END_DATE đã thay bằng last 30 days.

SELECT
  app_info.version AS app_version,
  COUNT(DISTINCT user_pseudo_id) AS users
FROM `herond-browser-prod.analytics_511186310.events_*`
WHERE event_name = 'user_engagement'
  AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY))
    AND FORMAT_DATE('%Y%m%d', CURRENT_DATE())
GROUP BY 1
ORDER BY 2 DESC
