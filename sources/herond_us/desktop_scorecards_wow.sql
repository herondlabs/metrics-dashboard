-- Source: DS-C4 — Desktop Scorecards + WoW (Eden's Browser Dashboard 2.0)
-- Page: 1 — Overview
--
-- ===== MODIFIED 2026-05-14 (v2): COALESCE(user_id, device_id) identity =====
-- Backup version cũ: _backup/scorecards_user_id_20260514_083855/desktop_scorecards_wow.sql.bak
--
-- IDENTITY rule (active user):
--   - Nếu user_id present  → dùng user_id (logged-in account, bao gồm cả wallet activity)
--   - Else nếu engagement event → dùng device_id (anonymous browser user)
--   - Else → loại khỏi count
--   → Đảm bảo KHÔNG miss anonymous users (chưa login mà vẫn engage browser).
--
-- DATE rule:
--   - last_date = MAX completed day có data (< CURRENT_DATE → exclude ngày đang chạy).
--   - DAU = ngày đã hoàn tất gần nhất; WAU = 7 ngày hoàn tất gần nhất; MAU = 30 ngày.
--
-- Platform CASE mở rộng cover wallet variants:
--   Windows: 'winx64-bc', 'winia32-bc', 'Windows'
--   macOS:   'osxarm64-bc', 'osx-bc', 'macOS', 'Mac OS X'
--
-- Notes:
--   * Pair với DS-C3 (mobile_scorecards_wow).
--   * Output schema giữ nguyên → pages/index.md không phải sửa.
-- ===========================================================================

WITH d_latest AS (
  SELECT MAX(DATE(event_timestamp)) AS last_date
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) < CURRENT_DATE()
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
  FROM `herond-browser-prod.analytics.events`, d_latest
  WHERE DATE(event_timestamp) BETWEEN DATE_SUB(d_latest.last_date, INTERVAL 29 DAY) AND d_latest.last_date
    AND ((user_id IS NOT NULL AND user_id != '') OR event_name = 'user_engagement')
)
SELECT
  (SELECT CAST(last_date AS STRING) FROM d_latest) AS data_as_of,

  -- DAU (last_date)
  (SELECT COUNT(DISTINCT active_id) FROM base, d_latest WHERE event_date = d_latest.last_date AND active_id IS NOT NULL) AS dau,
  (SELECT COUNT(DISTINCT active_id) FROM base, d_latest WHERE event_date = d_latest.last_date AND active_id IS NOT NULL AND os = 'Windows') AS dau_windows,
  (SELECT COUNT(DISTINCT active_id) FROM base, d_latest WHERE event_date = d_latest.last_date AND active_id IS NOT NULL AND os = 'macOS') AS dau_macos,

  -- WAU (last 7 completed days)
  (SELECT COUNT(DISTINCT active_id) FROM base, d_latest WHERE event_date BETWEEN DATE_SUB(d_latest.last_date, INTERVAL 6 DAY) AND d_latest.last_date AND active_id IS NOT NULL) AS wau,
  (SELECT COUNT(DISTINCT active_id) FROM base, d_latest WHERE event_date BETWEEN DATE_SUB(d_latest.last_date, INTERVAL 6 DAY) AND d_latest.last_date AND active_id IS NOT NULL AND os = 'Windows') AS wau_windows,
  (SELECT COUNT(DISTINCT active_id) FROM base, d_latest WHERE event_date BETWEEN DATE_SUB(d_latest.last_date, INTERVAL 6 DAY) AND d_latest.last_date AND active_id IS NOT NULL AND os = 'macOS') AS wau_macos,

  -- WAU prev week (cho WoW comparison)
  (SELECT COUNT(DISTINCT active_id) FROM base, d_latest WHERE event_date BETWEEN DATE_SUB(d_latest.last_date, INTERVAL 13 DAY) AND DATE_SUB(d_latest.last_date, INTERVAL 7 DAY) AND active_id IS NOT NULL) AS wau_prev_week,

  -- MAU (last 30 completed days)
  (SELECT COUNT(DISTINCT active_id) FROM base WHERE active_id IS NOT NULL) AS mau,
  (SELECT COUNT(DISTINCT active_id) FROM base WHERE active_id IS NOT NULL AND os = 'Windows') AS mau_windows,
  (SELECT COUNT(DISTINCT active_id) FROM base WHERE active_id IS NOT NULL AND os = 'macOS') AS mau_macos
