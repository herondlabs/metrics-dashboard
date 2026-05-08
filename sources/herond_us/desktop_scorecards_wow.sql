-- Source: DS-C4 — Desktop Scorecards + WoW (Eden's Browser Dashboard 2.0)
-- Page: 1 — Overview
-- Notes:
--   * Pair với DS-C3 (mobile_scorecards_wow). 11-column scorecard: DAU/WAU/MAU per platform + WoW prev_week.
--   * Dùng d_latest CTE pattern để lock date based on data presence.
--   * `winia32-bc` ĐÃ THÊM vào Windows CASE branch (theo conversion rules).
--   * Không dùng @DS_START_DATE/@DS_END_DATE — date logic tự include trong query.

WITH d_latest AS (
  SELECT MAX(DATE(event_timestamp)) AS last_date
  FROM `herond-browser-prod.analytics.events`
  WHERE event_name = 'user_engagement'
    AND DATE(event_timestamp) < CURRENT_DATE()
),
base AS (
  SELECT
    CASE WHEN platform IN ('winx64-bc', 'winia32-bc') THEN 'Windows'
         WHEN platform IN ('osxarm64-bc', 'osx-bc') THEN 'macOS'
    END AS os,
    (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id') AS device_id,
    DATE(event_timestamp) AS event_date
  FROM `herond-browser-prod.analytics.events`, d_latest
  WHERE event_name = 'user_engagement'
    AND DATE(event_timestamp) BETWEEN DATE_SUB(d_latest.last_date, INTERVAL 29 DAY) AND d_latest.last_date
)
SELECT
  (SELECT CAST(last_date AS STRING) FROM d_latest) AS data_as_of,
  (SELECT COUNT(DISTINCT device_id) FROM base, d_latest WHERE event_date = d_latest.last_date) AS dau,
  (SELECT COUNT(DISTINCT device_id) FROM base, d_latest WHERE event_date = d_latest.last_date AND os = 'Windows') AS dau_windows,
  (SELECT COUNT(DISTINCT device_id) FROM base, d_latest WHERE event_date = d_latest.last_date AND os = 'macOS') AS dau_macos,
  (SELECT COUNT(DISTINCT device_id) FROM base, d_latest WHERE event_date BETWEEN DATE_SUB(d_latest.last_date, INTERVAL 6 DAY) AND d_latest.last_date) AS wau,
  (SELECT COUNT(DISTINCT device_id) FROM base, d_latest WHERE event_date BETWEEN DATE_SUB(d_latest.last_date, INTERVAL 6 DAY) AND d_latest.last_date AND os = 'Windows') AS wau_windows,
  (SELECT COUNT(DISTINCT device_id) FROM base, d_latest WHERE event_date BETWEEN DATE_SUB(d_latest.last_date, INTERVAL 6 DAY) AND d_latest.last_date AND os = 'macOS') AS wau_macos,
  (SELECT COUNT(DISTINCT device_id) FROM base, d_latest WHERE event_date BETWEEN DATE_SUB(d_latest.last_date, INTERVAL 13 DAY) AND DATE_SUB(d_latest.last_date, INTERVAL 7 DAY)) AS wau_prev_week,
  (SELECT COUNT(DISTINCT device_id) FROM base) AS mau,
  (SELECT COUNT(DISTINCT device_id) FROM base WHERE os = 'Windows') AS mau_windows,
  (SELECT COUNT(DISTINCT device_id) FROM base WHERE os = 'macOS') AS mau_macos
