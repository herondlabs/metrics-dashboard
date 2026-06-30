-- Mobile Monthly Habitual Users (>=10 active days) — previous complete month +
-- a clean baseline month (skips the April-2026 anomaly).
WITH mb AS (
  SELECT FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 MONTH)) AS cur_start,
         FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 DAY))   AS cur_end,
         FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 3 MONTH)) AS base_start,
         FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 2 MONTH), INTERVAL 1 DAY)) AS base_end
),
d AS (
  SELECT user_pseudo_id AS id, _TABLE_SUFFIX AS dt
  FROM `herond-browser-prod.analytics_511186310.events_*`, mb
  WHERE _TABLE_SUFFIX BETWEEN mb.base_start AND mb.cur_end
    AND event_name = 'user_engagement' AND device.operating_system IN ('Android', 'iOS')
)
SELECT
  (SELECT COUNT(*) FROM (SELECT id FROM d, mb WHERE dt BETWEEN mb.cur_start AND mb.cur_end GROUP BY id HAVING COUNT(DISTINCT dt) >= 10)) AS mhu,
  (SELECT COUNT(*) FROM (SELECT id FROM d, mb WHERE dt BETWEEN mb.base_start AND mb.base_end GROUP BY id HAVING COUNT(DISTINCT dt) >= 10)) AS mhu_base
