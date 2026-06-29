-- Overview tab P1 — Mobile WHU (Weekly Habitual Users): distinct users with
-- >=3 active days in the rolling 7-day week, plus the prior week for WoW.
-- Product north-star per METRICS_ROADMAP.md §2.1. Mirrors mobile_scorecards_wow.sql
-- (GA4 sharded events_*, user_pseudo_id, user_engagement, device.operating_system).

WITH m_latest AS (
  SELECT MAX(_TABLE_SUFFIX) AS last_date
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX < FORMAT_DATE('%Y%m%d', CURRENT_DATE())
),
days AS (
  SELECT
    _TABLE_SUFFIX AS d,
    user_pseudo_id AS active_id
  FROM `herond-browser-prod.analytics_511186310.events_*`, m_latest
  WHERE _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', m_latest.last_date), INTERVAL 13 DAY)) AND m_latest.last_date
    AND event_name = 'user_engagement'
    AND device.operating_system IN ('Android', 'iOS')
),
cur AS (
  SELECT active_id, COUNT(DISTINCT d) AS active_days
  FROM days, m_latest
  WHERE d BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', m_latest.last_date), INTERVAL 6 DAY)) AND m_latest.last_date
  GROUP BY active_id
),
prev AS (
  SELECT active_id, COUNT(DISTINCT d) AS active_days
  FROM days, m_latest
  WHERE d BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', m_latest.last_date), INTERVAL 13 DAY)) AND FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', m_latest.last_date), INTERVAL 7 DAY))
  GROUP BY active_id
)
SELECT
  (SELECT COUNT(*) FROM cur  WHERE active_days >= 3) AS whu,
  (SELECT COUNT(*) FROM prev WHERE active_days >= 3) AS whu_prev_week
