-- Desktop WAU flow — decompose this week's WAU vs last week into
-- retained / churned / resurrected / new, so a WAU move is diagnosable.
-- W0 = last 7 days, W1 = the 7 days before, PRIOR = the ~8 weeks before W1.
-- Identity + platform mirror desktop_scorecards_wow.sql.

WITH dl AS (
  SELECT MAX(DATE(event_timestamp)) AS last_date
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) < CURRENT_DATE()
),
ids AS (
  SELECT
    DATE(event_timestamp) AS d,
    CASE
      WHEN user_id IS NOT NULL AND user_id != '' THEN user_id
      WHEN event_name = 'user_engagement' THEN (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id')
    END AS id
  FROM `herond-browser-prod.analytics.events`, dl
  WHERE DATE(event_timestamp) BETWEEN DATE_SUB(dl.last_date, INTERVAL 69 DAY) AND dl.last_date
    AND platform IN ('winx64-bc', 'winia32-bc', 'Windows', 'osxarm64-bc', 'osx-bc', 'macOS', 'Mac OS X')
    AND ((user_id IS NOT NULL AND user_id != '') OR event_name = 'user_engagement')
),
flags AS (
  SELECT id,
    MAX(IF(d BETWEEN DATE_SUB((SELECT last_date FROM dl), INTERVAL 6 DAY) AND (SELECT last_date FROM dl), 1, 0)) AS w0,
    MAX(IF(d BETWEEN DATE_SUB((SELECT last_date FROM dl), INTERVAL 13 DAY) AND DATE_SUB((SELECT last_date FROM dl), INTERVAL 7 DAY), 1, 0)) AS w1,
    MAX(IF(d BETWEEN DATE_SUB((SELECT last_date FROM dl), INTERVAL 69 DAY) AND DATE_SUB((SELECT last_date FROM dl), INTERVAL 14 DAY), 1, 0)) AS prior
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
