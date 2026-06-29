-- Source: DS10-Retention Desktop (Windows + macOS) (Eden's Browser Dashboard 2.0)
-- Page: 3 — Retention
-- Notes:
--   * Daily cohort with D1/D7/D14/D30 retention rates. Pair with DS9-Retention Mobile.
--   * Cohort identification: `is_new_user='true'` flag + `first_seen_date` param (Desktop pattern,
--     differs from Mobile which uses the `first_open` event because Firebase auto-fires it for each install).
--   * `winia32-bc` ADDED to the platform filter + Windows CASE branch.
--   * Cohort age threshold ALIGNED to 2 days (was INTERVAL 3 DAY in the original DS10) —
--     standardize with DS9-Retention Mobile.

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
  DATE_DIFF(DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY), c.cohort_date, DAY) AS cohort_age_days
FROM cohorts c
LEFT JOIN activity a ON c.uid = a.uid AND c.platform = a.platform AND a.active_date > c.cohort_date
WHERE c.cohort_date <= DATE_SUB(CURRENT_DATE(), INTERVAL 2 DAY)
GROUP BY c.platform, c.cohort_date
ORDER BY c.platform, c.cohort_date DESC
