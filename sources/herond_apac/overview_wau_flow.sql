-- Mobile WAU flow — decompose this week's WAU vs last week into
-- retained / churned / resurrected / new. GA4 sharded events_*, user_pseudo_id.
-- W0 = last 7 days, W1 = the 7 days before, PRIOR = the ~8 weeks before W1.

WITH ml AS (
  SELECT MAX(_TABLE_SUFFIX) AS last_date
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX < FORMAT_DATE('%Y%m%d', CURRENT_DATE())
),
ids AS (
  SELECT _TABLE_SUFFIX AS d, user_pseudo_id AS id
  FROM `herond-browser-prod.analytics_511186310.events_*`, ml
  WHERE _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', ml.last_date), INTERVAL 69 DAY)) AND ml.last_date
    AND event_name = 'user_engagement'
    AND device.operating_system IN ('Android', 'iOS')
),
flags AS (
  SELECT id,
    MAX(IF(d BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', (SELECT last_date FROM ml)), INTERVAL 6 DAY)) AND (SELECT last_date FROM ml), 1, 0)) AS w0,
    MAX(IF(d BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', (SELECT last_date FROM ml)), INTERVAL 13 DAY)) AND FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', (SELECT last_date FROM ml)), INTERVAL 7 DAY)), 1, 0)) AS w1,
    MAX(IF(d BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', (SELECT last_date FROM ml)), INTERVAL 69 DAY)) AND FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', (SELECT last_date FROM ml)), INTERVAL 14 DAY)), 1, 0)) AS prior
  FROM ids WHERE id IS NOT NULL GROUP BY id
)
SELECT
  COUNTIF(w0 = 1 AND w1 = 1)               AS retained,
  COUNTIF(w1 = 1 AND w0 = 0)               AS churned,
  COUNTIF(w0 = 1 AND w1 = 0 AND prior = 1) AS resurrected,
  COUNTIF(w0 = 1 AND w1 = 0 AND prior = 0) AS new_active,
  COUNTIF(w0 = 1)                          AS wau,
  COUNTIF(w1 = 1)                          AS wau_prev
FROM flags
