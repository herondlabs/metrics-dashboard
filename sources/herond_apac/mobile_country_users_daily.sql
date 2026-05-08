-- Source: DS-C5 — Mobile Country Daily (Eden's Browser Dashboard 2.0)
-- Page: 4 — Demographics
-- Notes:
--   * Time series daily by country, pivot Android/iOS thành column riêng.
--   * Output cardinality cao (date × country); consumer thường filter top-N country trước khi plot.
--   * @DS_START_DATE / @DS_END_DATE đã thay bằng last 30 days.

SELECT
  PARSE_DATE('%Y%m%d', event_date) AS date,
  geo.country AS country,
  COUNT(DISTINCT CASE WHEN device.operating_system = 'Android' THEN user_pseudo_id END) AS users_android,
  COUNT(DISTINCT CASE WHEN device.operating_system = 'iOS' THEN user_pseudo_id END) AS users_ios
FROM `herond-browser-prod.analytics_511186310.events_*`
WHERE event_name = 'user_engagement'
  AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY))
    AND FORMAT_DATE('%Y%m%d', CURRENT_DATE())
GROUP BY 1, 2
ORDER BY 1
