-- Overview tab — Mobile weekly active users by OS, last 26 ISO weeks.
-- Powers the WAU trend at WEEK grain on pages/overview.md (UNION'd with the
-- desktop weekly source in-page). Monthly/All-time grains reuse *_mau_monthly.
--
-- Mirrors mobile_scorecards_wow.sql: GA4 sharded events_*, identity =
-- user_pseudo_id, active = user_engagement, OS = device.operating_system.
-- Current partial week excluded.

WITH base AS (
  SELECT
    DATE_TRUNC(PARSE_DATE('%Y%m%d', _TABLE_SUFFIX), WEEK(MONDAY)) AS week_start,
    device.operating_system AS os,
    user_pseudo_id AS active_id
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX >= FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_TRUNC(CURRENT_DATE(), WEEK(MONDAY)), INTERVAL 26 WEEK))
    AND _TABLE_SUFFIX <  FORMAT_DATE('%Y%m%d', DATE_TRUNC(CURRENT_DATE(), WEEK(MONDAY)))
    AND event_name = 'user_engagement'
    AND device.operating_system IN ('Android', 'iOS')
)
SELECT
  week_start,
  os,
  COUNT(DISTINCT active_id) AS active_users
FROM base
GROUP BY 1, 2
ORDER BY 1, 2
