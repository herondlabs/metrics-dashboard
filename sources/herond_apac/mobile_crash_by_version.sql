-- Source: Mobile crashes by app version AND platform — last 30 days
-- Page: Overview (pages/index.md) — Stability section (catch bad releases)
-- Notes:
--   * Crash signal = Firebase `app_exception` (fatal). See mobile_crash_free_30d.sql.
--   * One row per (platform, app_info.version) — version strings are shared across
--     Android/iOS, so split by OS to see which platform a bad release is on.
--   * Threshold suppression: (platform, version) with < 100 active users dropped (noise).
-- Output schema: platform, app_version, active_users, crashed_users, crash_events, crash_free_users_rate
WITH latest AS (
  SELECT MAX(_TABLE_SUFFIX) AS last_date
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX < FORMAT_DATE('%Y%m%d', CURRENT_DATE())
)
SELECT
  device.operating_system AS platform,
  app_info.version AS app_version,
  COUNT(DISTINCT IF(event_name = 'user_engagement', user_pseudo_id, NULL)) AS active_users,
  COUNT(DISTINCT IF(event_name = 'app_exception', user_pseudo_id, NULL)) AS crashed_users,
  COUNTIF(event_name = 'app_exception') AS crash_events,
  ROUND(1 - SAFE_DIVIDE(
    COUNT(DISTINCT IF(event_name = 'app_exception', user_pseudo_id, NULL)),
    COUNT(DISTINCT IF(event_name = 'user_engagement', user_pseudo_id, NULL))), 4) AS crash_free_users_rate
FROM `herond-browser-prod.analytics_511186310.events_*`, latest
WHERE event_name IN ('user_engagement', 'app_exception')
  AND device.operating_system IN ('Android', 'iOS')
  AND _TABLE_SUFFIX BETWEEN
    FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', latest.last_date), INTERVAL 29 DAY))
    AND latest.last_date
GROUP BY platform, app_version
HAVING active_users >= 100
ORDER BY crash_events DESC
