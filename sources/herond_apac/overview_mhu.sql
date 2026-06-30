-- Mobile Monthly Habitual Users (>=10 active days in the calendar month), as a
-- monthly SERIES for the last 12 complete months. Includes the April-2026 month
-- on purpose; the dashboard's "Clean bot spike" toggle decides whether to drop it.
-- GA4 sharded events_*, identity = user_pseudo_id, active = user_engagement.
WITH days AS (
  SELECT
    DATE_TRUNC(PARSE_DATE('%Y%m%d', _TABLE_SUFFIX), MONTH) AS month,
    _TABLE_SUFFIX AS d,
    user_pseudo_id AS active_id
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX >= FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 12 MONTH))
    AND _TABLE_SUFFIX <  FORMAT_DATE('%Y%m%d', DATE_TRUNC(CURRENT_DATE(), MONTH))
    AND event_name = 'user_engagement'
    AND device.operating_system IN ('Android', 'iOS')
),
per_user AS (
  SELECT month, active_id, COUNT(DISTINCT d) AS active_days
  FROM days
  GROUP BY month, active_id
)
SELECT month, COUNT(*) AS mhu
FROM per_user
WHERE active_days >= 10
GROUP BY month
ORDER BY month
