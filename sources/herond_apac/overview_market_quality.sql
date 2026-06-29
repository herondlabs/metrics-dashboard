-- Market quality — top mobile markets with WoW WAU growth, so we can tell which
-- big markets are healthy vs vanity (lots of installs, shrinking usage).
-- GA4 sharded events_*, user_pseudo_id, geo.country.

WITH ml AS (
  SELECT MAX(_TABLE_SUFFIX) AS last_date
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX < FORMAT_DATE('%Y%m%d', CURRENT_DATE())
),
cur AS (
  SELECT geo.country AS country, COUNT(DISTINCT user_pseudo_id) AS wau
  FROM `herond-browser-prod.analytics_511186310.events_*`, ml
  WHERE event_name = 'user_engagement'
    AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', ml.last_date), INTERVAL 6 DAY)) AND ml.last_date
  GROUP BY 1
),
prev AS (
  SELECT geo.country AS country, COUNT(DISTINCT user_pseudo_id) AS wau_prev
  FROM `herond-browser-prod.analytics_511186310.events_*`, ml
  WHERE event_name = 'user_engagement'
    AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', ml.last_date), INTERVAL 13 DAY)) AND FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', ml.last_date), INTERVAL 7 DAY))
  GROUP BY 1
)
SELECT
  cur.country,
  cur.wau,
  prev.wau_prev,
  (cur.wau * 1.0 / NULLIF(prev.wau_prev, 0)) - 1 AS wow
FROM cur LEFT JOIN prev USING (country)
WHERE cur.country IS NOT NULL AND cur.wau >= 100
ORDER BY cur.wau DESC
LIMIT 8
