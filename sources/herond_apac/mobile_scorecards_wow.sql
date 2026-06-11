-- Source: DS-C3 — Mobile Scorecards + WoW (Eden's Browser Dashboard 2.0)
-- Page: 1 — Overview + Snapshot (pages/snapshot.md)
--
-- ===== MODIFIED 2026-05-21 (v3): MAU = previous calendar month =====
-- Backup of old version: _backup/vc_v1_*/mobile_scorecards_wow.sql
--
-- WINDOW semantics:
--   - DAU = most recent complete day (last_date < CURRENT_DATE)
--   - WAU = rolling 7 days ending at last_date
--   - MAU = full PREVIOUS calendar month. E.g. May → MAU = April.
--   - mau_prev_month = the month before that (for MoM compare). May → March.
-- Schema keeps the columns unchanged (only the meaning is renamed) → pages/index.md needs no edits.
-- ====================================================================

WITH m_latest AS (
  SELECT MAX(_TABLE_SUFFIX) AS last_date
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX < FORMAT_DATE('%Y%m%d', CURRENT_DATE())
),
mb AS (
  -- Calendar month boundaries as YYYYMMDD strings to match _TABLE_SUFFIX.
  SELECT
    FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 MONTH)) AS mau_start,
    FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 DAY))   AS mau_end,
    FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 2 MONTH)) AS mau_prev_start,
    FORMAT_DATE('%Y%m%d', DATE_SUB(DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 MONTH), INTERVAL 1 DAY)) AS mau_prev_end
)
SELECT
  m_latest.last_date AS data_as_of,
  mb.mau_start       AS mau_period_start,
  mb.mau_end         AS mau_period_end,

  -- DAU = most recent complete day
  (SELECT COUNT(DISTINCT user_pseudo_id) FROM `herond-browser-prod.analytics_511186310.events_*`, m_latest WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX = m_latest.last_date) AS dau,
  (SELECT COUNT(DISTINCT user_pseudo_id) FROM `herond-browser-prod.analytics_511186310.events_*`, m_latest WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX = m_latest.last_date AND device.operating_system = 'Android') AS dau_android,
  (SELECT COUNT(DISTINCT user_pseudo_id) FROM `herond-browser-prod.analytics_511186310.events_*`, m_latest WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX = m_latest.last_date AND device.operating_system = 'iOS') AS dau_ios,

  -- WAU = rolling 7 days
  (SELECT COUNT(DISTINCT user_pseudo_id) FROM `herond-browser-prod.analytics_511186310.events_*`, m_latest WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', m_latest.last_date), INTERVAL 6 DAY)) AND m_latest.last_date) AS wau,
  (SELECT COUNT(DISTINCT user_pseudo_id) FROM `herond-browser-prod.analytics_511186310.events_*`, m_latest WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', m_latest.last_date), INTERVAL 6 DAY)) AND m_latest.last_date AND device.operating_system = 'Android') AS wau_android,
  (SELECT COUNT(DISTINCT user_pseudo_id) FROM `herond-browser-prod.analytics_511186310.events_*`, m_latest WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', m_latest.last_date), INTERVAL 6 DAY)) AND m_latest.last_date AND device.operating_system = 'iOS') AS wau_ios,
  (SELECT COUNT(DISTINCT user_pseudo_id) FROM `herond-browser-prod.analytics_511186310.events_*`, m_latest WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', m_latest.last_date), INTERVAL 13 DAY)) AND FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', m_latest.last_date), INTERVAL 7 DAY))) AS wau_prev_week,

  -- MAU = full PREVIOUS month (e.g. April when today is May)
  (SELECT COUNT(DISTINCT user_pseudo_id) FROM `herond-browser-prod.analytics_511186310.events_*`, mb WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX BETWEEN mb.mau_start AND mb.mau_end) AS mau,
  (SELECT COUNT(DISTINCT user_pseudo_id) FROM `herond-browser-prod.analytics_511186310.events_*`, mb WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX BETWEEN mb.mau_start AND mb.mau_end AND device.operating_system = 'Android') AS mau_android,
  (SELECT COUNT(DISTINCT user_pseudo_id) FROM `herond-browser-prod.analytics_511186310.events_*`, mb WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX BETWEEN mb.mau_start AND mb.mau_end AND device.operating_system = 'iOS') AS mau_ios,

  -- MAU prev = the month before that (e.g. March when today is May) — for MoM compare
  (SELECT COUNT(DISTINCT user_pseudo_id) FROM `herond-browser-prod.analytics_511186310.events_*`, mb WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX BETWEEN mb.mau_prev_start AND mb.mau_prev_end) AS mau_prev_month
FROM m_latest, mb
