-- Overview tab — Desktop weekly active users by OS, last 26 ISO weeks.
-- Powers the WAU trend at WEEK grain on pages/overview.md (UNION'd with the
-- APAC weekly source in-page). Monthly/All-time grains reuse *_mau_monthly.
--
-- Identity rule mirrors desktop_scorecards_wow.sql:
--   user_id if present (logged-in / wallet), else device_id on user_engagement.
-- Platform CASE mirrors the same file (incl. wallet variants).
-- Current partial week excluded so the last point isn't an undercount.

WITH base AS (
  SELECT
    DATE_TRUNC(DATE(event_timestamp), WEEK(MONDAY)) AS week_start,
    CASE
      WHEN platform IN ('winx64-bc', 'winia32-bc', 'Windows')         THEN 'Windows'
      WHEN platform IN ('osxarm64-bc', 'osx-bc', 'macOS', 'Mac OS X') THEN 'macOS'
    END AS os,
    CASE
      WHEN user_id IS NOT NULL AND user_id != '' THEN user_id
      WHEN event_name = 'user_engagement' THEN (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id')
    END AS active_id
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) >= DATE_SUB(DATE_TRUNC(CURRENT_DATE(), WEEK(MONDAY)), INTERVAL 26 WEEK)
    AND DATE(event_timestamp) <  DATE_TRUNC(CURRENT_DATE(), WEEK(MONDAY))
    AND platform IN ('winx64-bc', 'winia32-bc', 'Windows', 'osxarm64-bc', 'osx-bc', 'macOS', 'Mac OS X')
    AND ((user_id IS NOT NULL AND user_id != '') OR event_name = 'user_engagement')
)
SELECT
  week_start,
  os,
  COUNT(DISTINCT active_id) AS active_users
FROM base
WHERE os IS NOT NULL AND active_id IS NOT NULL
GROUP BY 1, 2
ORDER BY 1, 2
