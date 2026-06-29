-- Overview tab P1 — Desktop WHU (Weekly Habitual Users): distinct users with
-- >=3 active days in the rolling 7-day week, plus the prior week for WoW.
-- Product north-star per METRICS_ROADMAP.md §2.1 (buildable now, no new events).
-- Identity + platform + window mirror desktop_scorecards_wow.sql.

WITH d_latest AS (
  SELECT MAX(DATE(event_timestamp)) AS last_date
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) < CURRENT_DATE()
),
days AS (
  SELECT
    DATE(event_timestamp) AS d,
    CASE
      WHEN user_id IS NOT NULL AND user_id != '' THEN user_id
      WHEN event_name = 'user_engagement' THEN (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id')
    END AS active_id
  FROM `herond-browser-prod.analytics.events`, d_latest
  WHERE DATE(event_timestamp) BETWEEN DATE_SUB(d_latest.last_date, INTERVAL 13 DAY) AND d_latest.last_date
    AND platform IN ('winx64-bc', 'winia32-bc', 'Windows', 'osxarm64-bc', 'osx-bc', 'macOS', 'Mac OS X')
    AND ((user_id IS NOT NULL AND user_id != '') OR event_name = 'user_engagement')
),
cur AS (
  SELECT active_id, COUNT(DISTINCT d) AS active_days
  FROM days, d_latest
  WHERE d BETWEEN DATE_SUB(d_latest.last_date, INTERVAL 6 DAY) AND d_latest.last_date
    AND active_id IS NOT NULL
  GROUP BY active_id
),
prev AS (
  SELECT active_id, COUNT(DISTINCT d) AS active_days
  FROM days, d_latest
  WHERE d BETWEEN DATE_SUB(d_latest.last_date, INTERVAL 13 DAY) AND DATE_SUB(d_latest.last_date, INTERVAL 7 DAY)
    AND active_id IS NOT NULL
  GROUP BY active_id
)
SELECT
  (SELECT COUNT(*) FROM cur  WHERE active_days >= 3) AS whu,
  (SELECT COUNT(*) FROM prev WHERE active_days >= 3) AS whu_prev_week
