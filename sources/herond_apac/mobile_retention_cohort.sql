-- Source: DS9-Retention Mobile (Android + iOS) (Eden's Browser Dashboard 2.0)
-- Page: 3 — Retention
-- Notes:
--   * Daily cohort with D1/D7/D14/D30 retention rates.
--   * Cohort identification: `first_open` event (Firebase auto) — Desktop counterpart uses the `is_new_user='true'` flag.
--   * 60-day window relative to the latest data day; cohort_age_days exposed for conditional NULL filtering.
--   * Does not use @DS_START_DATE/@DS_END_DATE — date logic is self-included in the query.

WITH latest AS (
  SELECT MAX(_TABLE_SUFFIX) AS last_date
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX < FORMAT_DATE('%Y%m%d', CURRENT_DATE())
),
cohorts AS (
  SELECT platform, uid, MIN(cohort_date) AS cohort_date
  FROM (
    SELECT
      device.operating_system AS platform,
      user_pseudo_id AS uid,
      PARSE_DATE('%Y%m%d', event_date) AS cohort_date
    FROM `herond-browser-prod.analytics_511186310.events_*`, latest
    WHERE event_name = 'first_open'
      AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', latest.last_date), INTERVAL 59 DAY)) AND latest.last_date
      AND device.operating_system IN ('Android', 'iOS')
  )
  GROUP BY platform, uid
),
activity AS (
  SELECT DISTINCT
    device.operating_system AS platform,
    user_pseudo_id AS uid,
    PARSE_DATE('%Y%m%d', event_date) AS active_date
  FROM `herond-browser-prod.analytics_511186310.events_*`, latest
  WHERE event_name = 'user_engagement'
    AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', latest.last_date), INTERVAL 59 DAY)) AND latest.last_date
    AND device.operating_system IN ('Android', 'iOS')
)
SELECT
  c.platform, c.cohort_date, COUNT(DISTINCT c.uid) AS cohort_size,
  COUNT(DISTINCT CASE WHEN DATE_DIFF(a.active_date, c.cohort_date, DAY) = 1 THEN c.uid END) AS d1_retained,
  COUNT(DISTINCT CASE WHEN DATE_DIFF(a.active_date, c.cohort_date, DAY) = 7 THEN c.uid END) AS d7_retained,
  COUNT(DISTINCT CASE WHEN DATE_DIFF(a.active_date, c.cohort_date, DAY) = 14 THEN c.uid END) AS d14_retained,
  COUNT(DISTINCT CASE WHEN DATE_DIFF(a.active_date, c.cohort_date, DAY) = 30 THEN c.uid END) AS d30_retained,
  ROUND(SAFE_DIVIDE(COUNT(DISTINCT CASE WHEN DATE_DIFF(a.active_date, c.cohort_date, DAY) = 1 THEN c.uid END), COUNT(DISTINCT c.uid)), 3) AS d1_rate,
  ROUND(SAFE_DIVIDE(COUNT(DISTINCT CASE WHEN DATE_DIFF(a.active_date, c.cohort_date, DAY) = 7 THEN c.uid END), COUNT(DISTINCT c.uid)), 3) AS d7_rate,
  ROUND(SAFE_DIVIDE(COUNT(DISTINCT CASE WHEN DATE_DIFF(a.active_date, c.cohort_date, DAY) = 14 THEN c.uid END), COUNT(DISTINCT c.uid)), 3) AS d14_rate,
  ROUND(SAFE_DIVIDE(COUNT(DISTINCT CASE WHEN DATE_DIFF(a.active_date, c.cohort_date, DAY) = 30 THEN c.uid END), COUNT(DISTINCT c.uid)), 3) AS d30_rate,
  DATE_DIFF(PARSE_DATE('%Y%m%d', latest.last_date), c.cohort_date, DAY) AS cohort_age_days
FROM cohorts c
LEFT JOIN activity a ON c.uid = a.uid AND c.platform = a.platform AND a.active_date > c.cohort_date
CROSS JOIN latest
WHERE c.cohort_date <= DATE_SUB(PARSE_DATE('%Y%m%d', latest.last_date), INTERVAL 2 DAY)
GROUP BY c.platform, c.cohort_date, latest.last_date
ORDER BY c.platform, c.cohort_date DESC
