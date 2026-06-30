-- Top mobile markets: MAU in the previous complete month + a clean baseline month
-- (skips the April-2026 anomaly by comparing to the month before it).
WITH mb AS (
  SELECT
    FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 MONTH)) AS cur_start,
    FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 DAY))   AS cur_end,
    FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 3 MONTH)) AS base_start,
    FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 2 MONTH), INTERVAL 1 DAY)) AS base_end
),
cur AS (
  SELECT geo.country AS country, COUNT(DISTINCT user_pseudo_id) AS mau
  FROM `herond-browser-prod.analytics_511186310.events_*`, mb
  WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX BETWEEN mb.cur_start AND mb.cur_end
  GROUP BY 1
),
base AS (
  SELECT geo.country AS country, COUNT(DISTINCT user_pseudo_id) AS mau
  FROM `herond-browser-prod.analytics_511186310.events_*`, mb
  WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX BETWEEN mb.base_start AND mb.base_end
  GROUP BY 1
)
SELECT cur.country, cur.mau, (cur.mau * 1.0 / NULLIF(base.mau, 0)) - 1 AS mom
FROM cur LEFT JOIN base USING (country)
WHERE cur.country IS NOT NULL AND cur.mau >= 100
ORDER BY cur.mau DESC
LIMIT 8
