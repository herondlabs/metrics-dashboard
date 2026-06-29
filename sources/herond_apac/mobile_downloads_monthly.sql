-- Source: Mobile · Downloads per month (Firebase first_open events)
-- Purpose: Snapshot Downloads KPI + chart, mobile half.
--
-- Definition: distinct devices that fired Firebase's auto-emitted `first_open`
-- event in a given calendar month. Firebase fires this exactly once per app
-- install, so the count is a clean proxy for new mobile installs.
--
-- Notes:
--   * Identity: user_pseudo_id (Firebase-managed install ID).
--   * Excludes `events_intraday_*` partial-export tables.
--   * Excludes the current partial month so the trend's right edge isn't
--     dragged down.
--
-- Output: month, android_downloads, ios_downloads, total_downloads

SELECT
  DATE_TRUNC(PARSE_DATE('%Y%m%d', _TABLE_SUFFIX), MONTH) AS month,
  COUNT(DISTINCT CASE WHEN device.operating_system = 'Android' THEN user_pseudo_id END) AS android_downloads,
  COUNT(DISTINCT CASE WHEN device.operating_system = 'iOS'     THEN user_pseudo_id END) AS ios_downloads,
  COUNT(DISTINCT user_pseudo_id) AS total_downloads
FROM `herond-browser-prod.analytics_511186310.events_*`
WHERE _TABLE_SUFFIX BETWEEN '20251101'
  AND FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY))
  AND _TABLE_SUFFIX NOT LIKE 'intraday_%'
  AND event_name = 'first_open'
GROUP BY 1
HAVING month < DATE_TRUNC(CURRENT_DATE(), MONTH)
ORDER BY 1
