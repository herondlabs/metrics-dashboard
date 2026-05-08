-- Source: DS-C3 — Mobile Scorecards + WoW (Eden's Browser Dashboard 2.0)
-- Page: 1 — Overview
-- Notes:
--   * Pair với DS-C4 (desktop_scorecards_wow). 11-column scorecard: DAU/WAU/MAU per platform + WoW prev_week.
--   * Dùng m_latest CTE pattern để lock date based on data presence (exclude tháng/ngày hiện tại chưa đầy đủ).
--   * Không dùng @DS_START_DATE/@DS_END_DATE — date logic tự include trong query.

WITH m_latest AS (
  SELECT MAX(_TABLE_SUFFIX) AS last_date
  FROM `herond-browser-prod.analytics_511186310.events_*`
  WHERE _TABLE_SUFFIX < FORMAT_DATE('%Y%m%d', CURRENT_DATE())
)
SELECT
  m_latest.last_date AS data_as_of,
  (SELECT COUNT(DISTINCT user_pseudo_id) FROM `herond-browser-prod.analytics_511186310.events_*`, m_latest WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX = m_latest.last_date) AS dau,
  (SELECT COUNT(DISTINCT user_pseudo_id) FROM `herond-browser-prod.analytics_511186310.events_*`, m_latest WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX = m_latest.last_date AND device.operating_system = 'Android') AS dau_android,
  (SELECT COUNT(DISTINCT user_pseudo_id) FROM `herond-browser-prod.analytics_511186310.events_*`, m_latest WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX = m_latest.last_date AND device.operating_system = 'iOS') AS dau_ios,
  (SELECT COUNT(DISTINCT user_pseudo_id) FROM `herond-browser-prod.analytics_511186310.events_*`, m_latest WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', m_latest.last_date), INTERVAL 6 DAY)) AND m_latest.last_date) AS wau,
  (SELECT COUNT(DISTINCT user_pseudo_id) FROM `herond-browser-prod.analytics_511186310.events_*`, m_latest WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', m_latest.last_date), INTERVAL 6 DAY)) AND m_latest.last_date AND device.operating_system = 'Android') AS wau_android,
  (SELECT COUNT(DISTINCT user_pseudo_id) FROM `herond-browser-prod.analytics_511186310.events_*`, m_latest WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', m_latest.last_date), INTERVAL 6 DAY)) AND m_latest.last_date AND device.operating_system = 'iOS') AS wau_ios,
  (SELECT COUNT(DISTINCT user_pseudo_id) FROM `herond-browser-prod.analytics_511186310.events_*`, m_latest WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', m_latest.last_date), INTERVAL 13 DAY)) AND FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', m_latest.last_date), INTERVAL 7 DAY))) AS wau_prev_week,
  (SELECT COUNT(DISTINCT user_pseudo_id) FROM `herond-browser-prod.analytics_511186310.events_*`, m_latest WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', m_latest.last_date), INTERVAL 29 DAY)) AND m_latest.last_date) AS mau,
  (SELECT COUNT(DISTINCT user_pseudo_id) FROM `herond-browser-prod.analytics_511186310.events_*`, m_latest WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', m_latest.last_date), INTERVAL 29 DAY)) AND m_latest.last_date AND device.operating_system = 'Android') AS mau_android,
  (SELECT COUNT(DISTINCT user_pseudo_id) FROM `herond-browser-prod.analytics_511186310.events_*`, m_latest WHERE event_name = 'user_engagement' AND _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(PARSE_DATE('%Y%m%d', m_latest.last_date), INTERVAL 29 DAY)) AND m_latest.last_date AND device.operating_system = 'iOS') AS mau_ios
FROM m_latest
