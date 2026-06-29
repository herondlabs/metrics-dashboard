-- Source: DS-C4 — Desktop Scorecards + WoW (Eden's Browser Dashboard 2.0)
-- Page: 1 — Overview + Snapshot (pages/snapshot.md)
--
-- ===== MODIFIED 2026-05-21 (v3): MAU = previous calendar month =====
-- Backup: _backup/vc_v1_*/desktop_scorecards_wow.sql
--
-- WINDOW semantics (per VC dashboard spec):
--   - DAU = most recent complete day (last_date < CURRENT_DATE — typically yesterday)
--   - WAU = rolling 7 days ending at last_date (kept same as old version)
--   - MAU = entire PREVIOUS MONTH (calendar month). E.g. today is May → MAU = April.
--   - mau_prev_month = the month before that (for MoM compare). E.g. May → mar.
-- Schema keeps columns unchanged → pages/index.md does not need editing.
-- ====================================================================
--
-- ===== MODIFIED 2026-05-14 (v2): COALESCE(user_id, device_id) identity =====
-- IDENTITY rule (active user):
--   - If user_id present  → use user_id (logged-in account, including wallet activity)
--   - Else if engagement event → use device_id (anonymous browser user)
--   - Else → exclude from count
--
-- Platform CASE expanded to cover wallet variants:
--   Windows: 'winx64-bc', 'winia32-bc', 'Windows'
--   macOS:   'osxarm64-bc', 'osx-bc', 'macOS', 'Mac OS X'
-- ===========================================================================

WITH d_latest AS (
  SELECT MAX(DATE(event_timestamp)) AS last_date
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) < CURRENT_DATE()
),
mb AS (
  -- Calendar month boundaries (anchor to current_date, not to last_date,
  -- so MAU always refers to "the entire previous month" by calendar rather than rolling).
  SELECT
    DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 MONTH) AS mau_start,       -- 1st of prev month
    DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 DAY)   AS mau_end,         -- last day of prev month
    DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 2 MONTH) AS mau_prev_start,  -- 1st of 2-months-ago
    DATE_SUB(DATE_SUB(DATE_TRUNC(CURRENT_DATE(), MONTH), INTERVAL 1 MONTH), INTERVAL 1 DAY) AS mau_prev_end
),
base AS (
  SELECT
    DATE(event_timestamp) AS event_date,
    CASE
      WHEN platform IN ('winx64-bc', 'winia32-bc', 'Windows')          THEN 'Windows'
      WHEN platform IN ('osxarm64-bc', 'osx-bc', 'macOS', 'Mac OS X')  THEN 'macOS'
    END AS os,
    CASE
      WHEN user_id IS NOT NULL AND user_id != '' THEN user_id
      WHEN event_name = 'user_engagement' THEN (SELECT value FROM UNNEST(parameters) WHERE key = 'device_id')
    END AS active_id
  FROM `herond-browser-prod.analytics.events`, d_latest, mb
  WHERE DATE(event_timestamp) >= mb.mau_prev_start
    AND DATE(event_timestamp) <= d_latest.last_date
    AND ((user_id IS NOT NULL AND user_id != '') OR event_name = 'user_engagement')
)
SELECT
  (SELECT CAST(last_date AS STRING) FROM d_latest) AS data_as_of,
  (SELECT CAST(mau_start AS STRING) FROM mb)       AS mau_period_start,
  (SELECT CAST(mau_end   AS STRING) FROM mb)       AS mau_period_end,

  -- DAU = most recent complete day (= yesterday if data fresh)
  (SELECT COUNT(DISTINCT active_id) FROM base, d_latest WHERE event_date = d_latest.last_date AND active_id IS NOT NULL) AS dau,
  (SELECT COUNT(DISTINCT active_id) FROM base, d_latest WHERE event_date = d_latest.last_date AND active_id IS NOT NULL AND os = 'Windows') AS dau_windows,
  (SELECT COUNT(DISTINCT active_id) FROM base, d_latest WHERE event_date = d_latest.last_date AND active_id IS NOT NULL AND os = 'macOS') AS dau_macos,

  -- WAU = rolling 7 days ending at last_date (kept same as old — no change required yet)
  (SELECT COUNT(DISTINCT active_id) FROM base, d_latest WHERE event_date BETWEEN DATE_SUB(d_latest.last_date, INTERVAL 6 DAY) AND d_latest.last_date AND active_id IS NOT NULL) AS wau,
  (SELECT COUNT(DISTINCT active_id) FROM base, d_latest WHERE event_date BETWEEN DATE_SUB(d_latest.last_date, INTERVAL 6 DAY) AND d_latest.last_date AND active_id IS NOT NULL AND os = 'Windows') AS wau_windows,
  (SELECT COUNT(DISTINCT active_id) FROM base, d_latest WHERE event_date BETWEEN DATE_SUB(d_latest.last_date, INTERVAL 6 DAY) AND d_latest.last_date AND active_id IS NOT NULL AND os = 'macOS') AS wau_macos,

  -- WAU prev week (for WoW comparison)
  (SELECT COUNT(DISTINCT active_id) FROM base, d_latest WHERE event_date BETWEEN DATE_SUB(d_latest.last_date, INTERVAL 13 DAY) AND DATE_SUB(d_latest.last_date, INTERVAL 7 DAY) AND active_id IS NOT NULL) AS wau_prev_week,

  -- MAU = entire PREVIOUS MONTH (calendar month, e.g. April when today is May)
  (SELECT COUNT(DISTINCT active_id) FROM base, mb WHERE event_date BETWEEN mb.mau_start AND mb.mau_end AND active_id IS NOT NULL) AS mau,
  (SELECT COUNT(DISTINCT active_id) FROM base, mb WHERE event_date BETWEEN mb.mau_start AND mb.mau_end AND active_id IS NOT NULL AND os = 'Windows') AS mau_windows,
  (SELECT COUNT(DISTINCT active_id) FROM base, mb WHERE event_date BETWEEN mb.mau_start AND mb.mau_end AND active_id IS NOT NULL AND os = 'macOS') AS mau_macos,

  -- MAU prev = the month before that (e.g. March when today is May) — for MoM compare
  (SELECT COUNT(DISTINCT active_id) FROM base, mb WHERE event_date BETWEEN mb.mau_prev_start AND mb.mau_prev_end AND active_id IS NOT NULL) AS mau_prev_month
