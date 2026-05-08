-- Source: Cohort_windows (Desktop) (Eden's Browser Dashboard 2.0)
-- Page: 3 — Retention
-- Notes:
--   * Weekly cohort retention (week_0 → week_5) với conditional NULL khi cohort chưa đủ tuổi.
--   * Pair với Cohort week (mobile_retention_cohort_weekly).
--   * Cohort: `is_new_user='true'` + `first_seen_date` (Desktop pattern).
--   * `winia32-bc` ĐÃ THÊM vào platform filter + Windows CASE branch.
--   * Observation date ALIGNED to DATE_SUB(CURRENT_DATE(), INTERVAL 2 DAY) — was INTERVAL 1 DAY,
--     standardize cohort age threshold = 2 days theo convention với daily cohort queries.

WITH cohorts AS (
  SELECT platform, uid, MIN(cohort_date) AS cohort_date
  FROM (
    SELECT
      CASE WHEN platform IN ('winx64-bc', 'winia32-bc') THEN 'Windows'
           WHEN platform IN ('osxarm64-bc', 'osx-bc') THEN 'macOS'
      END AS platform,
      (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id') AS uid,
      PARSE_DATE('%Y-%m-%d', (SELECT value FROM UNNEST(parameters) WHERE key = 'first_seen_date')) AS cohort_date
    FROM `herond-browser-prod.analytics.events`
    WHERE event_name = 'user_engagement'
      AND platform IN ('winx64-bc', 'winia32-bc', 'osxarm64-bc', 'osx-bc')
      AND (SELECT value FROM UNNEST(parameters) WHERE key = 'is_new_user') = 'true'
      AND DATE(event_timestamp) BETWEEN DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY) AND DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY)
  )
  GROUP BY platform, uid
),
activity AS (
  SELECT DISTINCT
    CASE WHEN platform IN ('winx64-bc', 'winia32-bc') THEN 'Windows'
         WHEN platform IN ('osxarm64-bc', 'osx-bc') THEN 'macOS'
    END AS platform,
    (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id') AS uid,
    DATE(event_timestamp) AS active_date
  FROM `herond-browser-prod.analytics.events`
  WHERE event_name = 'user_engagement'
    AND platform IN ('winx64-bc', 'winia32-bc', 'osxarm64-bc', 'osx-bc')
    AND DATE(event_timestamp) BETWEEN DATE_SUB(CURRENT_DATE(), INTERVAL 60 DAY) AND DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY)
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
  CASE WHEN DATE_DIFF(DATE_SUB(CURRENT_DATE(), INTERVAL 2 DAY), w.cohort_week, ISOWEEK) >= 2 THEN ROUND(SAFE_DIVIDE(w.week_1, w.cohort_size), 3) END AS week_1_rate,
  CASE WHEN DATE_DIFF(DATE_SUB(CURRENT_DATE(), INTERVAL 2 DAY), w.cohort_week, ISOWEEK) >= 3 THEN ROUND(SAFE_DIVIDE(w.week_2, w.cohort_size), 3) END AS week_2_rate,
  CASE WHEN DATE_DIFF(DATE_SUB(CURRENT_DATE(), INTERVAL 2 DAY), w.cohort_week, ISOWEEK) >= 4 THEN ROUND(SAFE_DIVIDE(w.week_3, w.cohort_size), 3) END AS week_3_rate,
  CASE WHEN DATE_DIFF(DATE_SUB(CURRENT_DATE(), INTERVAL 2 DAY), w.cohort_week, ISOWEEK) >= 5 THEN ROUND(SAFE_DIVIDE(w.week_4, w.cohort_size), 3) END AS week_4_rate,
  CASE WHEN DATE_DIFF(DATE_SUB(CURRENT_DATE(), INTERVAL 2 DAY), w.cohort_week, ISOWEEK) >= 6 THEN ROUND(SAFE_DIVIDE(w.week_5, w.cohort_size), 3) END AS week_5_rate
FROM weekly w
ORDER BY w.platform, w.cohort_week DESC
