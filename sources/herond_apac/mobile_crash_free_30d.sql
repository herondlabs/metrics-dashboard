-- Source: Mobile crash-free rate — last 30 days, by platform
-- Page: Overview (pages/index.md) — Stability section
-- Notes:
--   * Crash signal = Firebase auto-logged `app_exception` event (fatal crashes; all rows fatal=1).
--     No Crashlytics SDK/export needed — GA4 already collects this.
--   * crash_free_users_rate = 1 - (distinct users with a crash) / (distinct engaged users).
--   * Window: 30 complete days up to the latest data day (excludes today's partial table).
-- Output schema: platform, active_users, crashed_users, crash_events, crash_free_users_rate
WITH latest AS (
  SELECT MAX(_TABLE_SUFFIX) AS last_date
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX < FORMAT_DATE('%Y%m%d', CURRENT_DATE())
)
SELECT
  device.operating_system AS platform,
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
GROUP BY platform
ORDER BY platform
