-- Source: DS6a — Top Brands (Eden's Browser Dashboard 2.0)
-- Page: 4 — Demographics
-- Notes:
--   * Top 5 device brands by mobile MAU. Eden's PDF: Xiaomi, Samsung, Vivo, OPPO, Infinix.
--   * @DS_START_DATE / @DS_END_DATE replaced with last 30 days.

SELECT
  device.mobile_brand_name AS brand,
  COUNT(DISTINCT user_pseudo_id) AS users
FROM `herond-browser-prod.analytics_511186310.events_*`
WHERE event_name = 'user_engagement'
  AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY))
    AND FORMAT_DATE('%Y%m%d', CURRENT_DATE())
GROUP BY 1
ORDER BY 2 DESC
LIMIT 5
