-- Desktop WAU flow as a WEEKLY SERIES (last ~13 complete ISO weeks). Each week T
-- is decomposed vs the prior week and the ~8 weeks before it:
--   retained    = active in T AND T-1
--   churned     = active in T-1 but NOT T
--   resurrected = active in T, not T-1, but active in [T-9 .. T-2]
--   new_active  = active in T, not T-1, and not in [T-9 .. T-2]
-- Identity + platform mirror desktop_scorecards_wow.sql; partial current week excluded.
WITH aw AS (
  SELECT DISTINCT
    DATE_TRUNC(DATE(event_timestamp), WEEK(MONDAY)) AS wk,
    CASE
      WHEN user_id IS NOT NULL AND user_id != '' THEN user_id
      WHEN event_name = 'user_engagement' THEN (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id')
    END AS id
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) >= DATE_SUB(DATE_TRUNC(CURRENT_DATE(), WEEK(MONDAY)), INTERVAL 22 WEEK)
    AND DATE(event_timestamp) <  DATE_TRUNC(CURRENT_DATE(), WEEK(MONDAY))
    AND platform IN ('winx64-bc', 'winia32-bc', 'Windows', 'osxarm64-bc', 'osx-bc', 'macOS', 'Mac OS X')
    AND ((user_id IS NOT NULL AND user_id != '') OR event_name = 'user_engagement')
),
awx AS (SELECT wk, id FROM aw WHERE id IS NOT NULL),
emit AS (
  SELECT DISTINCT wk AS T FROM awx
  WHERE wk >= DATE_SUB(DATE_TRUNC(CURRENT_DATE(), WEEK(MONDAY)), INTERVAL 13 WEEK)
),
classify AS (
  SELECT
    e.T, a.id,
    MAX(IF(a.wk = e.T, 1, 0)) AS w0,
    MAX(IF(a.wk = DATE_SUB(e.T, INTERVAL 1 WEEK), 1, 0)) AS w1,
    MAX(IF(a.wk BETWEEN DATE_SUB(e.T, INTERVAL 9 WEEK) AND DATE_SUB(e.T, INTERVAL 2 WEEK), 1, 0)) AS prior
  FROM emit e
  JOIN awx a ON a.wk BETWEEN DATE_SUB(e.T, INTERVAL 9 WEEK) AND e.T
  GROUP BY e.T, a.id
)
SELECT
  T AS week_start,
  COUNTIF(w0 = 1 AND w1 = 1)               AS retained,
  COUNTIF(w1 = 1 AND w0 = 0)               AS churned,
  COUNTIF(w0 = 1 AND w1 = 0 AND prior = 1) AS resurrected,
  COUNTIF(w0 = 1 AND w1 = 0 AND prior = 0) AS new_active
FROM classify
GROUP BY T
ORDER BY T
