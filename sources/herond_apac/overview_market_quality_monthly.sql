-- Top mobile markets by MAU for the last complete month, with the two prior
-- months alongside so the dashboard can pick the comparison:
--   mau      = last complete month            (e.g. May 2026)
--   mau_prev = the immediately prior month     (e.g. Apr 2026 — the bot-spike month)
--   mau_base = the month before that           (e.g. Mar 2026 — last clean month)
-- "Clean bot spike" OFF → MoM = mau / mau_prev; ON → MoM = mau / mau_base.
WITH mb AS (
  SELECT
    FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 MONTH)) AS cur_start,
    FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 DAY))   AS cur_end,
    FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 2 MONTH)) AS prev_start,
    FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 MONTH), INTERVAL 1 DAY)) AS prev_end,
    FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 3 MONTH)) AS base_start,
    FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 2 MONTH), INTERVAL 1 DAY)) AS base_end
),
cur AS (
  SELECT geo.country AS country, COUNT(DISTINCT user_pseudo_id) AS mau
  FROM `herond-browser-prod.analytics_511186310.events_*`, mb
  WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX BETWEEN mb.cur_start AND mb.cur_end
  GROUP BY 1
),
prev AS (
  SELECT geo.country AS country, COUNT(DISTINCT user_pseudo_id) AS mau
  FROM `herond-browser-prod.analytics_511186310.events_*`, mb
  WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX BETWEEN mb.prev_start AND mb.prev_end
  GROUP BY 1
),
base AS (
  SELECT geo.country AS country, COUNT(DISTINCT user_pseudo_id) AS mau
  FROM `herond-browser-prod.analytics_511186310.events_*`, mb
  WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX BETWEEN mb.base_start AND mb.base_end
  GROUP BY 1
)
SELECT cur.country, cur.mau, prev.mau AS mau_prev, base.mau AS mau_base
FROM cur
LEFT JOIN prev USING (country)
LEFT JOIN base USING (country)
WHERE cur.country IS NOT NULL AND cur.mau >= 100
ORDER BY cur.mau DESC
LIMIT 8
