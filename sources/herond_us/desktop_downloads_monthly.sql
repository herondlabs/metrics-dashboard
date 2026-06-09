-- Source: Desktop — Downloads per month (click_download events)
-- Purpose: Snapshot page "Downloads per Month" bar chart.
--
-- Notes:
--   * Sum click_download events grouped by calendar month.
--   * Same event source as desktop_downloads_daily.sql, just rolled up to MONTH.
--   * Excludes current partial month to avoid right-edge dip.
--
-- Output schema: month, downloads

SELECT
  DATE_TRUNC(DATE(event_timestamp), MONTH) AS month,
  COUNT(DISTINCT event_id) AS downloads
FROM `herond-browser-prod.analytics.events`
WHERE event_name = 'click_download'
  AND DATE(event_timestamp) >= '2025-11-01'
  AND DATE(event_timestamp) < DATE_TRUNC(CURRENT_DATE(), MONTH)
GROUP BY 1
ORDER BY 1
