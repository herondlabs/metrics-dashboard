-- Source: Cohort week (Mobile) (Eden's Browser Dashboard 2.0)
-- Page: 3 — Retention
-- Notes:
--   * Weekly cohort retention (week_0 → week_5) với conditional NULL khi cohort chưa đủ tuổi quan sát.
--   * Cohort identification: `first_open` event (Mobile/Firebase pattern).
--   * ISOWEEK boundaries cho cohort_week + observation windows.
--   * Pair với `Cohort_windows` cho Desktop (dùng `is_new_user` thay vì `first_open`).
--   * Không dùng @DS_START_DATE/@DS_END_DATE — date logic tự include trong query.

WITH latest AS (
  SELECT MAX(_TABLE_SUFFIX) AS last_date
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX < FORMAT_DATE('%Y%m%d', CURRENT_DATE())
),
raw_cohorts AS (
  SELECT
    device.operating_system AS platform,
    user_pseudo_id AS uid,
    PARSE_DATE('%Y%m%d', event_date) AS cohort_date
  FROM `herond-browser-prod.analytics_511186310.events_*`, latest
  WHERE event_name = 'first_open'
    AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', latest.last_date), INTERVAL 59 DAY)) AND latest.last_date
    AND device.operating_system IN ('Android', 'iOS')
),
cohorts AS (
  SELECT platform, uid, MIN(cohort_date) AS cohort_date
  FROM raw_cohorts GROUP BY platform, uid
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
),
daily AS (
  SELECT c.platform, c.cohort_date, DATE_TRUNC(c.cohort_date, ISOWEEK) AS cohort_week, c.uid,
    DATE_DIFF(a.active_date, c.cohort_date, DAY) AS days_since
  FROM cohorts c LEFT JOIN activity a ON c.uid = a.uid AND c.platform = a.platform
),
weekly AS (
  SELECT platform, cohort_week, COUNT(DISTINCT uid) AS cohort_size,
    COUNT(DISTINCT CASE WHEN days_since BETWEEN 0 AND 6 THEN uid END) AS week_0,
    COUNT(DISTINCT CASE WHEN days_since BETWEEN 7 AND 13 THEN uid END) AS week_1,
    COUNT(DISTINCT CASE WHEN days_since BETWEEN 14 AND 20 THEN uid END) AS week_2,
    COUNT(DISTINCT CASE WHEN days_since BETWEEN 21 AND 27 THEN uid END) AS week_3,
    COUNT(DISTINCT CASE WHEN days_since BETWEEN 28 AND 34 THEN uid END) AS week_4,
    COUNT(DISTINCT CASE WHEN days_since BETWEEN 35 AND 41 THEN uid END) AS week_5
  FROM daily GROUP BY platform, cohort_week
)
SELECT w.platform, w.cohort_week, w.cohort_size,
  ROUND(SAFE_DIVIDE(w.week_0, w.cohort_size), 3) AS week_0_rate,
  CASE WHEN DATE_DIFF(PARSE_DATE('%Y%m%d', l.last_date), w.cohort_week, ISOWEEK) >= 2 THEN ROUND(SAFE_DIVIDE(w.week_1, w.cohort_size), 3) END AS week_1_rate,
  CASE WHEN DATE_DIFF(PARSE_DATE('%Y%m%d', l.last_date), w.cohort_week, ISOWEEK) >= 3 THEN ROUND(SAFE_DIVIDE(w.week_2, w.cohort_size), 3) END AS week_2_rate,
  CASE WHEN DATE_DIFF(PARSE_DATE('%Y%m%d', l.last_date), w.cohort_week, ISOWEEK) >= 4 THEN ROUND(SAFE_DIVIDE(w.week_3, w.cohort_size), 3) END AS week_3_rate,
  CASE WHEN DATE_DIFF(PARSE_DATE('%Y%m%d', l.last_date), w.cohort_week, ISOWEEK) >= 5 THEN ROUND(SAFE_DIVIDE(w.week_4, w.cohort_size), 3) END AS week_4_rate,
  CASE WHEN DATE_DIFF(PARSE_DATE('%Y%m%d', l.last_date), w.cohort_week, ISOWEEK) >= 6 THEN ROUND(SAFE_DIVIDE(w.week_5, w.cohort_size), 3) END AS week_5_rate
FROM weekly w CROSS JOIN latest l
ORDER BY w.platform, w.cohort_week DESC
