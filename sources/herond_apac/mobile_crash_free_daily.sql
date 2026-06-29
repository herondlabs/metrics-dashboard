-- Source: Mobile crash-free rate — daily trend by platform (last 60 days)
-- Page: Overview (pages/index.md) — Stability section (regression detection)
-- Notes:
--   * Crash signal = Firebase `app_exception` (fatal). See mobile_crash_free_30d.sql.
--   * Daily crash_free_users_rate; a sustained dip flags a bad release.
-- Output schema: date, platform, active_users, crashed_users, crash_free_users_rate
WITH latest AS (
  SELECT MAX(_TABLE_SUFFIX) AS last_date
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX < FORMAT_DATE('%Y%m%d', CURRENT_DATE())
)
SELECT
  PARSE_DATE('%Y%m%d', event_date) AS date,
  device.operating_system AS platform,
  COUNT(DISTINCT IF(event_name = 'user_engagement', user_pseudo_id, NULL)) AS active_users,
  COUNT(DISTINCT IF(event_name = 'app_exception', user_pseudo_id, NULL)) AS crashed_users,
  ROUND(1 - SAFE_DIVIDE(
    COUNT(DISTINCT IF(event_name = 'app_exception', user_pseudo_id, NULL)),
    COUNT(DISTINCT IF(event_name = 'user_engagement', user_pseudo_id, NULL))), 4) AS crash_free_users_rate
FROM `herond-browser-prod.analytics_511186310.events_*`, latest
WHERE event_name IN ('user_engagement', 'app_exception')
  AND device.operating_system IN ('Android', 'iOS')
  AND _TABLE_SUFFIX BETWEEN
    FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', latest.last_date), INTERVAL 59 DAY))
    AND latest.last_date
GROUP BY date, platform
ORDER BY date, platform
