-- Mobile WAU flow as a WEEKLY SERIES (last ~13 complete ISO weeks). Each week T is
-- decomposed vs the prior week and the ~8 weeks before it (retained / churned /
-- resurrected / new). GA4 sharded events_*, identity = user_pseudo_id, active =
-- user_engagement; partial current week excluded.
WITH aw AS (
  SELECT DISTINCT
    DATE_TRUNC(PARSE_DATE('%Y%m%d', _TABLE_SUFFIX), WEEK(MONDAY)) AS wk,
    user_pseudo_id AS id
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX >= FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_TRUNC(CURRENT_DATE(), WEEK(MONDAY)), INTERVAL 22 WEEK))
    AND _TABLE_SUFFIX <  FORMAT_DATE('%Y%m%d', DATE_TRUNC(CURRENT_DATE(), WEEK(MONDAY)))
    AND event_name = 'user_engagement'
    AND device.operating_system IN ('Android', 'iOS')
),
emit AS (
  SELECT DISTINCT wk AS T FROM aw
  WHERE wk >= DATE_SUB(DATE_TRUNC(CURRENT_DATE(), WEEK(MONDAY)), INTERVAL 13 WEEK)
),
classify AS (
  SELECT
    e.T, a.id,
    MAX(IF(a.wk = e.T, 1, 0)) AS w0,
    MAX(IF(a.wk = DATE_SUB(e.T, INTERVAL 1 WEEK), 1, 0)) AS w1,
    MAX(IF(a.wk BETWEEN DATE_SUB(e.T, INTERVAL 9 WEEK) AND DATE_SUB(e.T, INTERVAL 2 WEEK), 1, 0)) AS prior
  FROM emit e
  JOIN aw a ON a.wk BETWEEN DATE_SUB(e.T, INTERVAL 9 WEEK) AND e.T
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
