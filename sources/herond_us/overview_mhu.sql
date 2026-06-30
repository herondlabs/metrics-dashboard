-- Desktop Monthly Habitual Users (>=10 active days) — previous complete month +
-- a clean baseline month (skips the April-2026 anomaly).
WITH mb AS (
  SELECT DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 MONTH) AS cur_start,
         DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 DAY)   AS cur_end,
         DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 3 MONTH) AS base_start,
         DATE_SUB(DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 2 MONTH), INTERVAL 1 DAY) AS base_end
),
d AS (
  SELECT
    CASE WHEN user_id IS NOT NULL AND user_id != '' THEN user_id
         WHEN event_name = 'user_engagement' THEN (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id') END AS id,
    DATE(event_timestamp) AS dt
  FROM `herond-browser-prod.analytics.events`, mb
  WHERE DATE(event_timestamp) BETWEEN mb.base_start AND mb.cur_end
    AND platform IN ('winx64-bc', 'winia32-bc', 'Windows', 'osxarm64-bc', 'osx-bc', 'macOS', 'Mac OS X')
    AND ((user_id IS NOT NULL AND user_id != '') OR event_name = 'user_engagement')
)
SELECT
  (SELECT COUNT(*) FROM (SELECT id FROM d, mb WHERE dt BETWEEN mb.cur_start AND mb.cur_end AND id IS NOT NULL GROUP BY id HAVING COUNT(DISTINCT dt) >= 10)) AS mhu,
  (SELECT COUNT(*) FROM (SELECT id FROM d, mb WHERE dt BETWEEN mb.base_start AND mb.base_end AND id IS NOT NULL GROUP BY id HAVING COUNT(DISTINCT dt) >= 10)) AS mhu_base
