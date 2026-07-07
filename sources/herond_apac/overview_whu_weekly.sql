-- Mobile Weekly Habitual Users (>=3 active days in the ISO week), as a weekly
-- SERIES for the last 14 complete weeks. Powers the habitual-users sparkline at
-- WEEK grain. GA4 sharded events_*, identity = user_pseudo_id, active =
-- user_engagement; the current partial week is excluded.
WITH days AS (
  SELECT
    DATE_TRUNC(PARSE_DATE('%Y%m%d', _TABLE_SUFFIX), WEEK(MONDAY)) AS week_start,
    _TABLE_SUFFIX AS d,
    user_pseudo_id AS active_id
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX >= FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_TRUNC(CURRENT_DATE(), WEEK(MONDAY)), INTERVAL 14 WEEK))
    AND _TABLE_SUFFIX <  FORMAT_DATE('%Y%m%d', DATE_TRUNC(CURRENT_DATE(), WEEK(MONDAY)))
    AND event_name = 'user_engagement'
    AND device.operating_system IN ('Android', 'iOS')
),
per_user AS (
  SELECT week_start, active_id, COUNT(DISTINCT d) AS active_days
  FROM days
  GROUP BY week_start, active_id
)
SELECT week_start, COUNT(*) AS whu
FROM per_user
WHERE active_days >= 3
GROUP BY week_start
ORDER BY week_start
