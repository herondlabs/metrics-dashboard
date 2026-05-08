-- Source: 6C — Downloads by Platform & Version (Eden's Browser Dashboard 2.0)
-- Page: 0 — Homepage
-- Notes:
--   * Aggregate click_download events by platform_group + browser_version.
--   * ⚠️ Platform field này KHÁC với user_engagement queries:
--       - click_download events: platform = OS string ("Windows 10", "Mac OS X", ...) detected from UA
--       - user_engagement events: platform = browser build code ("winx64-bc", "osxarm64-bc", ...)
--     → Vẫn giữ LIKE 'Windows%' / 'Mac%' (không thêm 'winia32-bc' — không phù hợp ở đây).
--   * Original event_timestamp BETWEEN TIMESTAMP(...) đã thay bằng DATE(event_timestamp) BETWEEN
--     DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY) AND DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY).

SELECT
  CASE
    WHEN platform LIKE 'Windows%' THEN 'Windows'
    WHEN platform LIKE 'Mac%' THEN 'Mac'
  END AS platform_group,
  browser_version,
  COUNT(DISTINCT event_id) AS downloads
FROM `herond-browser-prod.analytics.events`
WHERE event_name = 'click_download'
  AND (platform LIKE 'Windows%' OR platform LIKE 'Mac%')
  AND DATE(event_timestamp) BETWEEN DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
    AND DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY)
GROUP BY 1, 2
ORDER BY 3 DESC
